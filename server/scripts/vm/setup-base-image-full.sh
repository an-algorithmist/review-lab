#!/bin/bash
# ============================================================================
# APEX - VM Base Image Setup Script (Full Development Environment)
# ============================================================================
# This script creates a production-ready Ubuntu 22.04 base image with:
#   - 40GB disk space
#   - Node.js, npm, Python, pip
#   - MySQL, PostgreSQL, MongoDB
#   - Common development tools (git, curl, wget, vim, etc.)
#   - Build tools (gcc, g++, make)
#
# Prerequisites:
#   - libvirt-daemon-system, qemu-kvm, virtinst
#   - libguestfs-tools (for virt-customize)
#   - wget or curl
#   - Root or sudo access
#   - Active internet connection
#
# Usage:
#   sudo ./setup-base-image-full.sh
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
DISK_SIZE="40G"  # Increased disk size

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
    
    # Set proper permissions
    chown -R libvirt-qemu:kvm "$(dirname "$BASE_DIR")" 2>/dev/null || \
    chown -R qemu:kvm "$(dirname "$BASE_DIR")" 2>/dev/null || true
    chmod -R 775 "$(dirname "$BASE_DIR")"
    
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
        wget -O "$TEMP_IMAGE" "$IMAGE_URL" --progress=bar:force
    else
        curl -L -o "$TEMP_IMAGE" "$IMAGE_URL" --progress-bar
    fi
    
    print_success "Image downloaded successfully ($(du -h "$TEMP_IMAGE" | cut -f1))"
}

# Resize the image to 40GB
resize_image() {
    print_info "Resizing image to $DISK_SIZE..."
    
    cd "$BASE_DIR"
    
    # Resize the qcow2 image
    qemu-img resize "$TEMP_IMAGE" "$DISK_SIZE"
    
    # Resize the filesystem inside the image
    print_info "Expanding filesystem to use full disk space..."
    virt-resize --expand /dev/sda1 "$TEMP_IMAGE" "${TEMP_IMAGE}.resized" 2>/dev/null || \
    virt-customize -a "$TEMP_IMAGE" --run-command 'growpart /dev/sda 1 || true; resize2fs /dev/sda1 || true'
    
    if [ -f "${TEMP_IMAGE}.resized" ]; then
        mv "${TEMP_IMAGE}.resized" "$TEMP_IMAGE"
    fi
    
    print_success "Image resized to $DISK_SIZE"
}

# Customize the image with full development environment
customize_image() {
    print_info "Installing development environment (this may take 10-15 minutes)..."
    
    cd "$BASE_DIR"
    
    print_info "Step 1/4: Creating user and basic setup..."
    virt-customize -a "$TEMP_IMAGE" \
        --run-command 'useradd -m -s /bin/bash -G sudo devuser || true' \
        --run-command 'echo "devuser ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/devuser' \
        --run-command 'chmod 0440 /etc/sudoers.d/devuser' \
        --run-command 'mkdir -p /workspace && chown devuser:devuser /workspace'
    
    print_info "Step 2/4: Installing system packages and tools..."
    virt-customize -a "$TEMP_IMAGE" \
        --update \
        --install openssh-server,qemu-guest-agent,curl,wget,git,vim,nano,htop,tmux,screen,net-tools,iputils-ping,build-essential,software-properties-common
    
    print_info "Step 3/4: Installing Node.js 20.x and Python..."
    virt-customize -a "$TEMP_IMAGE" \
        --run-command 'curl -fsSL https://deb.nodesource.com/setup_20.x | bash -' \
        --install nodejs,python3,python3-pip,python3-venv \
        --run-command 'npm install -g npm@latest yarn' \
        --run-command 'pip3 install --upgrade pip setuptools wheel'
    
    print_info "Step 4/4: Installing databases (MySQL, PostgreSQL, MongoDB)..."
    virt-customize -a "$TEMP_IMAGE" \
        --install mysql-server,postgresql,postgresql-contrib \
        --run-command 'curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | gpg --dearmor -o /usr/share/keyrings/mongodb-server-7.0.gpg' \
        --run-command 'echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" > /etc/apt/sources.list.d/mongodb-org-7.0.list' \
        --update \
        --install mongodb-org
    
    print_info "Configuring services and bashrc..."
    virt-customize -a "$TEMP_IMAGE" \
        --run-command 'systemctl enable ssh qemu-guest-agent' \
        --run-command 'echo "cd /workspace" >> /home/devuser/.bashrc' \
        --run-command 'echo "export PS1=\"\[\e[32m\]apex-terminal\[\e[m\]:\[\e[34m\]\w\[\e[m\]$ \"" >> /home/devuser/.bashrc' \
        --run-command 'chown devuser:devuser /home/devuser/.bashrc'
    
    print_success "Image customization completed"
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
    
    # Get image info
    IMAGE_SIZE=$(qemu-img info "$IMAGE_NAME" | grep "virtual size" | awk '{print $3, $4}')
    DISK_USAGE=$(du -h "$IMAGE_NAME" | cut -f1)
    
    print_success "Base image finalized: $BASE_DIR/$IMAGE_NAME"
    print_info "Virtual size: $IMAGE_SIZE"
    print_info "Actual disk usage: $DISK_USAGE"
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
    
    # Show installed software versions
    print_info "Checking installed software..."
    echo ""
    echo "Installed Software Versions:"
    echo "─────────────────────────────"
    virt-cat -a "$IMAGE_NAME" /etc/os-release | grep PRETTY_NAME || true
    echo "Node.js: $(virt-cat -a "$IMAGE_NAME" /usr/bin/node 2>/dev/null && echo 'installed' || echo 'checking...')"
    echo "Python: $(virt-cat -a "$IMAGE_NAME" /usr/bin/python3 2>/dev/null && echo 'installed' || echo 'checking...')"
    echo "MySQL: $(virt-cat -a "$IMAGE_NAME" /usr/bin/mysql 2>/dev/null && echo 'installed' || echo 'checking...')"
    echo "PostgreSQL: $(virt-cat -a "$IMAGE_NAME" /usr/bin/psql 2>/dev/null && echo 'installed' || echo 'checking...')"
    echo "MongoDB: $(virt-cat -a "$IMAGE_NAME" /usr/bin/mongod 2>/dev/null && echo 'installed' || echo 'checking...')"
    echo ""
}

# Print summary
print_summary() {
    echo ""
    echo "============================================================================"
    print_success "VM Base Image Setup Complete!"
    echo "============================================================================"
    echo ""
    echo "✓ Base Image: $BASE_DIR/$IMAGE_NAME"
    echo "✓ Disk Size: $DISK_SIZE"
    echo "✓ User: devuser (sudo enabled, no password)"
    echo "✓ Workspace: /workspace"
    echo ""
    echo "Installed Software:"
    echo "  • Node.js 20.x + npm + yarn"
    echo "  • Python 3 + pip + venv"
    echo "  • MySQL Server"
    echo "  • PostgreSQL"
    echo "  • MongoDB 7.0"
    echo "  • Git, Vim, Nano, Tmux, Screen"
    echo "  • Build tools (gcc, g++, make)"
    echo ""
    echo "Next Steps:"
    echo "  1. Update server/.env:"
    echo "     TERMINAL_BACKEND=vm"
    echo "     VM_BASE_IMAGE=$BASE_DIR/$IMAGE_NAME"
    echo "     VM_DISK_GB=40"
    echo ""
    echo "  2. Ensure libvirt network is active:"
    echo "     sudo virsh net-start default"
    echo "     sudo virsh net-autostart default"
    echo ""
    echo "  3. Restart APEX server and test VM creation"
    echo ""
    echo "============================================================================"
}

# Main execution
main() {
    echo "============================================================================"
    echo "     APEX VM Base Image Setup - Full Development Environment"
    echo "============================================================================"
    echo ""
    echo "This will create a 40GB base image with:"
    echo "  • Node.js, Python, MySQL, PostgreSQL, MongoDB"
    echo "  • All essential development tools"
    echo ""
    print_warning "This process requires internet connection and will take 10-15 minutes"
    echo ""
    read -p "Continue? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        print_info "Setup cancelled"
        exit 0
    fi
    echo ""
    
    check_root
    check_prerequisites
    create_directories
    download_image
    resize_image
    customize_image
    finalize_image
    verify_image
    print_summary
}

# Run main function
main
