# VM Host Setup

APEX executes submitted projects only in KVM/libvirt VMs. These steps require a Linux host with hardware virtualization enabled.

## Install Host Packages

Ubuntu/Debian example:

```bash
sudo apt update
sudo apt install -y \
  qemu-kvm libvirt-daemon-system libvirt-clients \
  virtinst libguestfs-tools genisoimage virtiofsd
sudo systemctl enable --now libvirtd
```

Verify KVM and libvirt:

```bash
test -e /dev/kvm
virsh -c qemu:///system list --all
```

Add the account that runs APEX to the host groups, then log out and back in:

```bash
sudo usermod -aG libvirt,kvm "$USER"
```

## Network

APEX defaults to libvirt's `default` network. Start and persist it:

```bash
sudo virsh net-start default      # omit if already active
sudo virsh net-autostart default
virsh -c qemu:///system net-info default
```

Generated VM interfaces use libvirt port isolation and the `clean-traffic` filter to block peer VM traffic and spoofing. Do not remove those domain XML controls.

## Build the Base Image

```bash
npm --prefix server run vm:setup
```

The script downloads Ubuntu 22.04, installs SSH, qemu-guest-agent, and development tools, creates an unprivileged `devuser`, aligns its UID/GID with the invoking account, and writes:

```text
/var/lib/apex/vms/base/ubuntu-22.04-base.qcow2
```

Verify it:

```bash
qemu-img info /var/lib/apex/vms/base/ubuntu-22.04-base.qcow2
```

The configured 40 GB disk is sparse; its virtual size is not its initial host usage.

## Configure APEX

Copy `server/.env.example` to `server/.env` and verify these values:

```env
VM_BASE_IMAGE=/var/lib/apex/vms/base/ubuntu-22.04-base.qcow2
VM_DISKS_PATH=/var/lib/apex/vms/disks
VM_KEYS_PATH=/var/lib/apex/vms/keys
VM_ISOS_PATH=/var/lib/apex/vms/isos
LIBVIRT_URI=qemu:///system
LIBVIRT_NETWORK=default
VM_MEMORY_MB=1536
VM_CPUS=2
VM_DISK_GB=40
MAX_VMS_PER_USER=1
MAX_ACTIVE_VMS=2
```

`VM_WORKSPACE_UID` and `VM_WORKSPACE_GID` must match the account running the API when virtiofs passthrough is used. Defaults are derived from that process.

## Lifecycle

1. The API authorizes an owner/project pair and reserves a `starting` session.
2. A durable project workspace is mounted at `/workspace` with virtiofs.
3. A sparse overlay, per-session SSH key, cloud-init ISO, and libvirt domain are created.
4. The session becomes `active` only after networking, SSH, cloud-init, and the workspace mount are ready.
5. Closing the last terminal marks the VM `idle`; reopening before expiry reuses it.
6. Cleanup destroys and undefines the domain before deleting resources. Uncertain cleanup moves to `cleanup_failed` and retries without deleting disks or keys.

## Verification

Run the automated checks:

```bash
npm --prefix server test
```

Then start APEX, submit a small ZIP, and verify:

- The same owner/project reuses one VM.
- A second owner receives a different domain and workspace authorization.
- Five terminals can coexist and closing one does not close the others.
- Closing the last terminal leaves the VM idle until timeout.
- Files edited in the VM remain visible in the browser IDE and project ZIP.
- A server on an allowed guest port loads through the Preview tab.

## Troubleshooting

### `Failed to connect socket to /var/run/libvirt/libvirt-sock`

Start `libvirtd`, verify `qemu:///system`, and apply group membership with a new login session.

### VM has no IP

Confirm the configured libvirt network is active and `dnsmasq` can provide leases. Check `virsh domifaddr <domain> --source lease`.

### SSH or cloud-init times out

Inspect the serial console and qemu guest agent state. Rebuild the base image after provisioning changes rather than installing packages on every boot.

### Workspace is read-only

Confirm `VM_WORKSPACE_UID`/`VM_WORKSPACE_GID` match the API account and rebuild the base image if the guest identity is stale.

### Cleanup remains `cleanup_failed`

Restore libvirt connectivity first. APEX intentionally retains resources until shutdown and undefinition can be verified.
