#!/bin/bash
# ============================================================================
# APEX - VM Base Image Setup Script
# ============================================================================
# This script downloads and customizes an Ubuntu 22.04 Cloud Image to use
# as the base for APEX terminal VMs. It installs all necessary development
# tools, runtime environments, and configurations.
#
# Prerequisites:
#   - libvirt-daemon-system, qemu-kvm, virtinst
#   - libguestfs-tools (for virt-customize)
#   - wget or curl
#   - Root or sudo access
#
# Usage:
#   sudo ./setup-base-image.sh
# ============================================================================

set -e  # Exit on error
set -u  # Exit on undefined variable

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
BASE_DIR="/var/lib/apex/vms/base"
IMAGE_URL="https://cloud-images.ubuntu.com/jammy/current/jammy-server-cloudimg-amd64.img"
IMAGE_NAME="ubuntu-22.04-base.qcow2"
TEMP_IMAGE="ubuntu-22.04-temp.qcow2"
NODE_VERSION="20.19.5"
NODE_DIRECTORY="node-v${NODE_VERSION}-linux-x64"
NODE_ARCHIVE="${NODE_DIRECTORY}.tar.xz"
NODE_URL="https://nodejs.org/dist/v${NODE_VERSION}/${NODE_ARCHIVE}"
NODE_SHA256="315046739a513a70e03a4a55a8afda8cf979f30852e576075c340084e3f8ac0f"
WORKSPACE_UID="${VM_WORKSPACE_UID:-${SUDO_UID:-1000}}"
WORKSPACE_GID="${VM_WORKSPACE_GID:-${SUDO_GID:-1000}}"

# Print colored messages
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
check_root() {
    if [[ $EUID -ne 0 ]]; then
        print_error "This script must be run as root (use sudo)"
        exit 1
    fi
}

# Check prerequisites
check_prerequisites() {
    print_info "Checking prerequisites..."
    
    local missing_packages=()
    
    # Check for required packages
    if ! command -v virt-customize &> /dev/null; then
        missing_packages+=("libguestfs-tools")
    fi
    
    if ! command -v virsh &> /dev/null; then
        missing_packages+=("libvirt-daemon-system")
    fi
    
    if ! command -v qemu-img &> /dev/null; then
        missing_packages+=("qemu-kvm")
    fi

    if [ ! -x /usr/libexec/virtiofsd ] && [ ! -x /usr/lib/qemu/virtiofsd ]; then
        missing_packages+=("virtiofsd")
    fi
    
    if ! command -v wget &> /dev/null && ! command -v curl &> /dev/null; then
        missing_packages+=("wget")
    fi
    
    if [ ${#missing_packages[@]} -gt 0 ]; then
        print_error "Missing required packages: ${missing_packages[*]}"
        print_info "Install them with: apt install ${missing_packages[*]}"
        exit 1
    fi
    
    print_success "All prerequisites satisfied"
}

# Create directory structure
create_directories() {
    print_info "Creating directory structure..."
    mkdir -p "$BASE_DIR"
    mkdir -p "$(dirname "$BASE_DIR")/disks"
    mkdir -p "$(dirname "$BASE_DIR")/keys"
    mkdir -p "$(dirname "$BASE_DIR")/isos"
    mkdir -p "$(dirname "$BASE_DIR")/logs"
    print_success "Directory structure created"
}

# Download Ubuntu Cloud Image
download_image() {
    print_info "Downloading Ubuntu 22.04 Cloud Image..."
    
    cd "$BASE_DIR"
    
    if [ -f "$TEMP_IMAGE" ]; then
        print_warning "Temporary image already exists, removing..."
        rm -f "$TEMP_IMAGE"
    fi
    
    if command -v wget &> /dev/null; then
        wget -O "$TEMP_IMAGE" "$IMAGE_URL"
    else
        curl -L -o "$TEMP_IMAGE" "$IMAGE_URL"
    fi
    
    print_success "Image downloaded successfully"
}

download_node_runtime() {
    print_info "Downloading Node.js ${NODE_VERSION} runtime..."
    cd "$BASE_DIR"

    rm -rf "$NODE_ARCHIVE" "$NODE_DIRECTORY"
    if command -v wget &> /dev/null; then
        wget -O "$NODE_ARCHIVE" "$NODE_URL"
    else
        curl -L -o "$NODE_ARCHIVE" "$NODE_URL"
    fi

    echo "${NODE_SHA256}  ${NODE_ARCHIVE}" | sha256sum -c -
    tar -xJf "$NODE_ARCHIVE"
    print_success "Node.js runtime downloaded and verified"
}

# Customize the image with virt-customize
customize_image() {
    print_info "Baking VM services and development tools into the base image..."
    
    cd "$BASE_DIR"
    
    virt-customize --network -a "$TEMP_IMAGE" \
        --copy-in "$BASE_DIR/$NODE_DIRECTORY:/opt" \
        --install 'openssh-server,qemu-guest-agent,fuse3,curl,wget,git,vim,nano,build-essential,ca-certificates,gnupg,python3,python3-pip,python3-venv,htop,tmux,net-tools,unzip,zip,jq' \
        --run-command "cp -a /opt/${NODE_DIRECTORY}/. /usr/local/ && rm -rf /opt/${NODE_DIRECTORY}" \
        --run-command "owner=\$(getent passwd ${WORKSPACE_UID} | cut -d: -f1); if [ -n \"\$owner\" ] && [ \"\$owner\" != devuser ]; then usermod -u 60000 \"\$owner\"; fi" \
        --run-command "group=\$(getent group ${WORKSPACE_GID} | cut -d: -f1); if [ -n \"\$group\" ] && [ \"\$group\" != devuser ]; then groupmod -g 60000 \"\$group\"; fi" \
        --run-command "useradd -m -u ${WORKSPACE_UID} -s /bin/bash devuser || usermod -u ${WORKSPACE_UID} devuser" \
        --run-command "groupmod -g ${WORKSPACE_GID} devuser" \
        --run-command 'rm -f /etc/sudoers.d/devuser' \
        --run-command 'gpasswd -d devuser sudo >/dev/null 2>&1 || true' \
        --run-command 'mkdir -p /workspace && chown devuser:devuser /workspace' \
        --run-command 'echo "cd /workspace" >> /home/devuser/.bashrc' \
        --run-command 'echo "export PS1=\"\[\e[32m\]apex-terminal\[\e[m\]:\[\e[34m\]\w\[\e[m\]$ \"" >> /home/devuser/.bashrc' \
        --run-command 'systemctl enable ssh || true' \
        --run-command 'systemctl enable qemu-guest-agent || true'
    
    print_success "Image customization completed"
    print_success "Runtime services and development tools are baked into the reusable image"
}

# Convert and finalize image
finalize_image() {
    print_info "Finalizing base image..."
    
    cd "$BASE_DIR"
    
    # Backup existing image if present
    if [ -f "$IMAGE_NAME" ]; then
        print_warning "Existing base image found, creating backup..."
        mv "$IMAGE_NAME" "${IMAGE_NAME}.backup.$(date +%Y%m%d_%H%M%S)"
    fi
    
    # Rename temp image to final name
    mv "$TEMP_IMAGE" "$IMAGE_NAME"
    
    # Set proper permissions
    chmod 644 "$IMAGE_NAME"
    chown libvirt-qemu:kvm "$IMAGE_NAME" 2>/dev/null || chown qemu:kvm "$IMAGE_NAME" 2>/dev/null || true
    rm -rf "$NODE_ARCHIVE" "$NODE_DIRECTORY"
    
    # Get image info
    IMAGE_SIZE=$(qemu-img info "$IMAGE_NAME" | grep "virtual size" | awk '{print $3, $4}')
    
    print_success "Base image finalized: $BASE_DIR/$IMAGE_NAME"
    print_info "Image size: $IMAGE_SIZE"
}

# Verify the image
verify_image() {
    print_info "Verifying image integrity..."
    
    cd "$BASE_DIR"
    
    if qemu-img check "$IMAGE_NAME" > /dev/null 2>&1; then
        print_success "Image verification passed"
    else
        print_error "Image verification failed"
        exit 1
    fi
}

# Print summary
print_summary() {
    echo ""
    echo "============================================================================"
    print_success "VM Base Image Setup Complete!"
    echo "============================================================================"
    echo ""
    echo "Base Image Location: $BASE_DIR/$IMAGE_NAME"
    echo ""
    echo "Next Steps:"
    echo "  1. Configure environment variables in server/.env:"
    echo "     VM_BASE_IMAGE=$BASE_DIR/$IMAGE_NAME"
    echo ""
    echo "  2. Ensure libvirt default network is active:"
    echo "     sudo virsh net-start default"
    echo "     sudo virsh net-autostart default"
    echo ""
    echo "  3. Start your APEX server and test VM terminal creation"
    echo ""
    echo "============================================================================"
}

# Main execution
main() {
    echo "============================================================================"
    echo "           APEX VM Base Image Setup Script"
    echo "============================================================================"
    echo ""
    
    check_root
    check_prerequisites
    create_directories
    download_image
    download_node_runtime
    customize_image
    finalize_image
    verify_image
    print_summary
}

# Run main function
main
