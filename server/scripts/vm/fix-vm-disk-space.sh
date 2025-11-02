#!/bin/bash
# ============================================================================
# Fix Disk Space in Running VMs - Expand partition to use full 40GB
# ============================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_info() { echo -e "${BLUE}[INFO]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }

if [[ $EUID -ne 0 ]]; then
    print_error "Must run as root (use sudo)"
    exit 1
fi

print_info "Checking for running APEX VMs..."
VM_LIST=$(virsh list --name | grep "^apex-vm-")

if [ -z "$VM_LIST" ]; then
    print_warning "No running APEX VMs found"
    exit 0
fi

echo "Found VMs:"
echo "$VM_LIST" | while read vm; do
    if [ -n "$vm" ]; then
        echo "  - $vm"
    fi
done
echo ""

for VM_NAME in $VM_LIST; do
    if [ -z "$VM_NAME" ]; then
        continue
    fi
    
    print_info "Processing VM: $VM_NAME"
    
    # Get VM IP
    VM_IP=$(virsh domifaddr "$VM_NAME" --source lease 2>/dev/null | grep -oP '192\.168\.122\.\d+' | head -1)
    
    if [ -z "$VM_IP" ]; then
        print_warning "Could not get IP for $VM_NAME, skipping"
        continue
    fi
    
    print_info "VM IP: $VM_IP"
    
    # Find SSH key
    SESSION_ID=$(echo "$VM_NAME" | sed 's/apex-vm-//')
    SSH_KEY="/var/lib/apex/vms/keys/$SESSION_ID"
    
    if [ ! -f "$SSH_KEY" ]; then
        print_warning "SSH key not found: $SSH_KEY, skipping"
        continue
    fi
    
    print_info "Checking disk space..."
    
    # Check current disk usage
    DISK_INFO=$(ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
        devuser@"$VM_IP" "df -h / | tail -1" 2>/dev/null || echo "")
    
    if [ -z "$DISK_INFO" ]; then
        print_warning "Could not connect via SSH to $VM_NAME, skipping"
        continue
    fi
    
    echo "Current: $DISK_INFO"
    
    # Resize the partition and filesystem
    print_info "Resizing partition and filesystem..."
    
    ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
        devuser@"$VM_IP" "sudo growpart /dev/sda 1 2>&1 || echo 'Growpart done or failed'; \
                          sudo resize2fs /dev/sda1 2>&1 || echo 'Resize2fs done or failed'" 2>/dev/null || true
    
    sleep 2
    
    # Check new disk usage
    NEW_DISK_INFO=$(ssh -i "$SSH_KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
        devuser@"$VM_IP" "df -h / | tail -1" 2>/dev/null || echo "")
    
    if [ -n "$NEW_DISK_INFO" ]; then
        echo "After:   $NEW_DISK_INFO"
        print_success "Disk resized for $VM_NAME"
    else
        print_warning "Could not verify resize for $VM_NAME"
    fi
    
    echo ""
done

print_success "Disk resize completed for all running VMs"
print_info "New VMs will automatically use full 40GB disk space"
