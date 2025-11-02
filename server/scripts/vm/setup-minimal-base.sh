#!/bin/bash
# ============================================================================
# APEX - Minimal VM Base Image Setup (Cloud-Init will install everything)
# ============================================================================

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

print_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Config
BASE_DIR="/var/lib/apex/vms/base"
IMAGE_URL="https://cloud-images.ubuntu.com/jammy/current/jammy-server-cloudimg-amd64.img"
IMAGE_NAME="ubuntu-22.04-base.qcow2"
TEMP_IMAGE="ubuntu-22.04-temp.qcow2"
DISK_SIZE="40G"

# Check root
if [[ $EUID -ne 0 ]]; then
    print_error "Must run as root (use sudo)"
    exit 1
fi

print_info "Creating APEX VM Base Image (40GB, minimal setup)"
print_info "All development tools will be installed on first VM boot via cloud-init"
echo ""

# Create dirs
mkdir -p "$BASE_DIR" "$(dirname "$BASE_DIR")/"{disks,keys,isos,logs}
chown -R ani:kvm "$(dirname "$BASE_DIR")" 2>/dev/null || true
chmod -R 775 "$(dirname "$BASE_DIR")"

# Download
cd "$BASE_DIR"
if [ ! -f "$TEMP_IMAGE" ]; then
    print_info "Downloading Ubuntu 22.04 Cloud Image..."
    wget -O "$TEMP_IMAGE" "$IMAGE_URL" --progress=bar:force
else
    print_info "Using existing downloaded image"
fi

# Resize to 40GB
print_info "Resizing image to $DISK_SIZE..."
qemu-img resize "$TEMP_IMAGE" "$DISK_SIZE"

# Simple customization (NO NETWORK NEEDED)
print_info "Basic setup (creating devuser, no package installation)..."
virt-customize -a "$TEMP_IMAGE" \
    --run-command 'useradd -m -s /bin/bash -G sudo devuser 2>/dev/null || true' \
    --run-command 'echo "devuser ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/devuser' \
    --run-command 'chmod 0440 /etc/sudoers.d/devuser' \
    --run-command 'mkdir -p /workspace && chown devuser:devuser /workspace' \
    --run-command 'echo "cd /workspace" >> /home/devuser/.bashrc' \
    --run-command 'chown devuser:devuser /home/devuser/.bashrc'

# Finalize
print_info "Finalizing..."
if [ -f "$IMAGE_NAME" ]; then
    mv "$IMAGE_NAME" "${IMAGE_NAME}.backup.$(date +%Y%m%d_%H%M%S)"
fi
mv "$TEMP_IMAGE" "$IMAGE_NAME"
chmod 644 "$IMAGE_NAME"
chown ani:kvm "$IMAGE_NAME" 2>/dev/null || chown qemu:kvm "$IMAGE_NAME" 2>/dev/null || true

# Verify
qemu-img check "$IMAGE_NAME" >/dev/null 2>&1 || { print_error "Image verification failed"; exit 1; }

print_success "Base image created: $BASE_DIR/$IMAGE_NAME"
IMAGE_SIZE=$(qemu-img info "$IMAGE_NAME" | grep "virtual size")
print_info "$IMAGE_SIZE"

echo ""
echo "============================================================================"
print_success "Setup Complete!"
echo "============================================================================"
echo ""
echo "✓ Base image: $BASE_DIR/$IMAGE_NAME"
echo "✓ Disk size: $DISK_SIZE"
echo "✓ User: devuser (sudo, no password)"
echo ""
echo "On first VM boot, cloud-init will install:"
echo "  • Node.js 20.x, Python 3, pip"
echo "  • MySQL, PostgreSQL, MongoDB"
echo "  • Git, build tools, common utilities"
echo ""
echo "Next: Update server/.env with:"
echo "  TERMINAL_BACKEND=vm"
echo "  VM_BASE_IMAGE=$BASE_DIR/$IMAGE_NAME"
echo "  VM_DISK_GB=40"
echo ""
print_success "Ready to create VMs!"
echo "============================================================================"
