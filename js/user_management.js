// ==================== USER MANAGEMENT, RBAC & AUDIT LOG (ENHANCED) ====================

const appPagesList = [
    { key: 'dashboard', label: '1. Dashboard' },
    { key: 'warga', label: '2. Data Warga' },
    { key: 'kk', label: '3. Kartu Keluarga' },
    { key: 'surat', label: '4. Layanan Surat' },
    { key: 'kas', label: '5. Kas RT' },
    { key: 'iuran', label: '6. Iuran RT' },
    { key: 'arisan', label: '7. Arisan RT' },
    { key: 'pengaduan', label: '8. Pengaduan Warga' },
    { key: 'informasi', label: '9. Informasi Warga' },
    { key: 'kegiatan', label: '9. Kegiatan & Donasi' },
    { key: 'laporan-kas', label: '10. Laporan Kas RT' },
    { key: 'pengaturan', label: '10. Pengaturan & Users' }
];

// ==================== ACTIVITY AUDIT LOG ====================
let systemActivityLogs = JSON.parse(localStorage.getItem('rt_activity_logs') || '[]');

function logUserActivity(action, detail) {
    const actor = currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()})` : 'Sistem / Tamu';
    const now = new Date();
    const timestamp = now.toLocaleDateString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

    systemActivityLogs.unshift({
        id: Date.now(),
        timestamp,
        actor,
        action,
        detail
    });

    // Simpan maksimal 200 log terbaru agar riwayat audit tetap lengkap
    if (systemActivityLogs.length > 200) {
        systemActivityLogs = systemActivityLogs.slice(0, 200);
    }

    window.systemActivityLogs = systemActivityLogs;
    localStorage.setItem('rt_activity_logs', JSON.stringify(systemActivityLogs));
    renderActivityLogsPanel();
    if (typeof pushAuditLogsToSupabase === 'function') {
        pushAuditLogsToSupabase([systemActivityLogs[0]]);
    } else if (typeof pushToSupabase === 'function') {
        pushToSupabase();
    }
}

async function clearActivityLogs() {
    if (!currentUser || !['admin', 'ketua'].includes(currentUser.role)) {
        alert('Hanya Super Admin atau Ketua RT yang dapat menghapus log aktivitas.');
        return;
    }
    if (confirm('Hapus seluruh riwayat log aktivitas sistem?')) {
        systemActivityLogs = [];
        window.systemActivityLogs = [];
        localStorage.setItem('rt_activity_logs', JSON.stringify(systemActivityLogs));
        if (typeof clearAuditLogsFromSupabase === 'function') {
            await clearAuditLogsFromSupabase();
        }
        renderActivityLogsPanel();
        if (typeof showToast === 'function') showToast('Riwayat log aktivitas berhasil dibersihkan.', 'info');
    }
}

function renderActivityLogsPanel() {
    const userTableBody = document.getElementById('user-table-body');
    if (!userTableBody) return;

    const parentCard = userTableBody.closest('.bg-white');
    if (!parentCard || !parentCard.parentElement) return;

    let logContainer = document.getElementById('activity-logs-card');
    if (!logContainer) {
        logContainer = document.createElement('div');
        logContainer.id = 'activity-logs-card';
        logContainer.className = 'bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4 mt-6';
        parentCard.parentElement.appendChild(logContainer);
    }

    const recentLogs = systemActivityLogs.slice(0, 15);
    const rowsHtml = recentLogs.length > 0
        ? recentLogs.map(log => `
            <tr class="hover:bg-slate-50 transition border-b border-slate-100 text-xs">
                <td class="py-2.5 px-3 text-slate-500 whitespace-nowrap font-mono text-[11px]">${log.timestamp}</td>
                <td class="py-2.5 px-3 font-bold text-slate-700">${log.actor}</td>
                <td class="py-2.5 px-3">
                    <span class="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-semibold text-[11px]">${log.action}</span>
                </td>
                <td class="py-2.5 px-3 text-slate-600">${log.detail}</td>
            </tr>
        `).join('')
        : `<tr><td colspan="4" class="py-6 text-center text-slate-400 text-xs">Belum ada catatan aktivitas pengguna.</td></tr>`;

    logContainer.innerHTML = `
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3">
            <div>
                <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
                    <i class="fa-solid fa-clock-rotate-left text-indigo-600"></i>
                    <span>Log Aktivitas Pengguna (Audit Trail)</span>
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">Rekam jejak otomatis login, perubahan akun, reset sandi, dan konfigurasi sistem.</p>
            </div>
            <button onclick="clearActivityLogs()" class="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 rounded-xl text-xs font-semibold transition flex items-center gap-1.5">
                <i class="fa-solid fa-trash-can"></i>
                <span>Bersihkan Log</span>
            </button>
        </div>
        <div class="overflow-x-auto max-h-64 overflow-y-auto">
            <table class="w-full text-left text-xs border-collapse">
                <thead class="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 sticky top-0">
                    <tr>
                        <th class="py-2.5 px-3 w-36">Waktu</th>
                        <th class="py-2.5 px-3 w-48">Pengguna</th>
                        <th class="py-2.5 px-3 w-40">Aktivitas</th>
                        <th class="py-2.5 px-3">Keterangan</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    ${rowsHtml}
                </tbody>
            </table>
        </div>
    `;
}

// ==================== AUTENTIKASI LOGIN & LOGOUT ====================
function processLogin(e) {
    e.preventDefault();
    const usernameInput = document.getElementById('login-username').value.trim();
    const passwordInput = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');

    errorEl.classList.add('hidden');

    const foundUser = dataUsers.find(u =>
        u.username.toLowerCase() === usernameInput.toLowerCase() && u.password === passwordInput
    );

    if (foundUser) {
        currentUser = foundUser;
        saveState();
        logUserActivity('Login Sistem', `Berhasil masuk menggunakan akun "${foundUser.username}".`);
        showMainApp();
        if (window.AndroidNative && typeof window.AndroidNative.syncUserRole === 'function') {
            window.AndroidNative.syncUserRole(foundUser.role || '');
        }
        showToast(`Selamat datang kembali, ${foundUser.name}!`);
    } else {
        errorEl.innerText = "Username atau password salah! (Coba demo: admin / 123)";
        errorEl.classList.remove('hidden');
    }
}

function quickFillLogin(username, password) {
    document.getElementById('login-username').value = username;
    document.getElementById('login-password').value = password;
    document.getElementById('login-error').classList.add('hidden');
}

function forceAutoLogoutOnClose() {
    currentUser = null;
    try {
        sessionStorage.removeItem('rt_current_user');
        localStorage.removeItem('rt_current_user');
        if (window.AndroidNative && typeof window.AndroidNative.syncUserRole === 'function') {
            window.AndroidNative.syncUserRole('');
        }
    } catch (e) {}
}

window.addEventListener('pagehide', function () {
    // sessionStorage otomatis terhapus saat tab/jendela ditutup;
    // bersihkan juga sisa key di localStorage agar sesi tidak terbaca ulang.
    try {
        localStorage.removeItem('rt_current_user');
    } catch (e) {}
});

function processLogout() {
    if (confirm("Apakah Anda yakin ingin keluar dari sistem?")) {
        if (currentUser) {
            logUserActivity('Logout Sistem', `Keluar dari sesi akun "${currentUser.username}".`);
        }
        forceAutoLogoutOnClose();
        saveState();
        showLoginScreen();
        showToast("Anda telah berhasil keluar.", "info");
    }
}

function showLoginScreen() {
    document.getElementById('login-screen').classList.remove('hidden');
    document.getElementById('app-screen').classList.add('hidden');
    document.getElementById('login-form').reset();
    document.getElementById('login-error').classList.add('hidden');
}

function showMainApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-screen').classList.remove('hidden');
    applyRolePermissions();
}

// ==================== TABEL USER & RESET PASSWORD CEPAT ====================
function renderUsersTable() {
    const tbody = document.getElementById('user-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    const roleBadges = {
        admin: 'bg-rose-100 text-rose-800 border-rose-300',
        ketua: 'bg-sky-100 text-sky-800 border-sky-300',
        bendahara: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        sekretaris: 'bg-indigo-100 text-indigo-800 border-indigo-300',
        warga: 'bg-slate-100 text-slate-700 border-slate-300'
    };

    const roleLabels = {
        admin: 'Super Admin',
        ketua: 'Ketua RT',
        bendahara: 'Bendahara',
        sekretaris: 'Sekretaris',
        warga: 'Warga RT'
    };

    dataUsers.forEach((u, idx) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100 text-xs";

        let wargaLinked = '-';
        if (u.role === 'warga' && u.wargaId) {
            const w = dataWarga.find(item => item.id === u.wargaId);
            if (w) wargaLinked = `${w.nama} (Blok ${w.norumah})`;
        }

        const isMainAdmin = u.username.toLowerCase() === 'admin';

        tr.innerHTML = `
            <td class="py-3 px-3 text-center text-slate-400">${idx + 1}</td>
            <td class="py-3 px-3 font-bold text-slate-800">
                ${u.name}
                ${isMainAdmin ? '<span class="ml-1.5 px-1.5 py-0.5 text-[9px] bg-slate-800 text-white rounded font-mono">UTAMA</span>' : ''}
            </td>
            <td class="py-3 px-3 font-mono font-semibold text-slate-600">${u.username}</td>
            <td class="py-3 px-3">
                <span class="px-2.5 py-1 rounded-md text-[11px] font-bold border ${roleBadges[u.role] || 'bg-slate-100 text-slate-700'}">
                    ${roleLabels[u.role] || u.role}
                </span>
            </td>
            <td class="py-3 px-3 text-slate-500">${wargaLinked}</td>
            <td class="py-3 px-3 text-center whitespace-nowrap space-x-1">
                <button onclick="openUserModal(${u.id})" class="px-2 py-1 bg-amber-50 text-amber-700 rounded-md font-semibold hover:bg-amber-100 border border-amber-200 transition" title="Edit Data & Hak Akses">
                    Edit Akses
                </button>
                <button onclick="quickResetUserPassword(${u.id})" class="px-2 py-1 bg-sky-50 text-sky-700 rounded-md font-semibold hover:bg-sky-100 border border-sky-200 transition" title="Reset Kata Sandi Pengguna">
                    Reset PW
                </button>
                <button onclick="deleteUser(${u.id})" ${isMainAdmin ? 'disabled title="Akun Super Admin utama dilindungi" class="px-2 py-1 bg-slate-100 text-slate-400 rounded-md cursor-not-allowed"' : 'class="px-2 py-1 bg-rose-50 text-rose-600 rounded-md font-semibold hover:bg-rose-100 border border-rose-200 transition"'}>
                    Hapus
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });

    renderRolePermissionsOverviewTable();
    renderActivityLogsPanel();
}

function quickResetUserPassword(userId) {
    const user = dataUsers.find(u => u.id === userId);
    if (!user) return;

    const newPassword = prompt(`Masukkan kata sandi baru untuk akun "${user.name}" (${user.username}):`, '123456');
    if (newPassword === null) return; // Dibatalkan

    const trimmedPw = newPassword.trim();
    if (trimmedPw.length < 3) {
        alert('Kata sandi baru minimal harus terdiri dari 3 karakter!');
        return;
    }

    user.password = trimmedPw;
    if (currentUser && currentUser.id === user.id) {
        currentUser.password = trimmedPw;
    }

    saveState();
    logUserActivity('Reset Password', `Kata sandi untuk user "${user.username}" (${user.name}) telah direset.`);
    showToast(`Kata sandi untuk ${user.name} berhasil diperbarui!`);
}

// ==================== MODAL USER & OTOMATISASI CHECKBOX RBAC ====================
function renderModalPagePermissionsTable(userPermissions = null, selectedRole = 'admin') {
    const tbody = document.getElementById('user-modal-perms-tbody');
    if (!tbody) return;

    const defaults = typeof getDefaultPermissionsForRole === 'function' ? getDefaultPermissionsForRole(selectedRole) : {};
    const perms = userPermissions ? { ...defaults, ...userPermissions } : defaults;
    const usernameVal = (document.getElementById('user-modal-username')?.value || '').trim().toLowerCase();
    const isMainAdmin = usernameVal === 'admin';

    let html = '';
    appPagesList.forEach(p => {
        const pagePerm = perms[p.key] || { write: false, read: false, hidden: false };
        const lockPengaturan = isMainAdmin && p.key === 'pengaturan';

        html += `
            <tr class="hover:bg-slate-50 transition border-b border-slate-100 text-xs">
                <td class="py-2.5 px-3 font-medium text-slate-700">
                    ${p.label}
                    ${lockPengaturan ? '<span class="ml-1 text-[10px] text-rose-600 font-semibold">(Terkunci)</span>' : ''}
                </td>
                <td class="py-2.5 px-2 text-center bg-sky-50/50">
                    <input type="checkbox" id="user-perm-${p.key}-write" ${pagePerm.write || lockPengaturan ? 'checked' : ''} 
                           ${lockPengaturan ? 'disabled' : ''}
                           onchange="handleHiddenCheckboxToggle('${p.key}', 'write')"
                           class="w-4 h-4 text-sky-600 rounded border-slate-300 focus:ring-sky-500 cursor-pointer">
                </td>
                <td class="py-2.5 px-2 text-center bg-amber-50/50">
                    <input type="checkbox" id="user-perm-${p.key}-read" ${pagePerm.read || lockPengaturan ? 'checked' : ''} 
                           ${lockPengaturan ? 'disabled' : ''}
                           onchange="handleHiddenCheckboxToggle('${p.key}', 'read')"
                           class="w-4 h-4 text-amber-600 rounded border-slate-300 focus:ring-amber-500 cursor-pointer">
                </td>
                <td class="py-2.5 px-2 text-center bg-rose-50/50">
                    <input type="checkbox" id="user-perm-${p.key}-hidden" ${!lockPengaturan && pagePerm.hidden ? 'checked' : ''} 
                           ${lockPengaturan ? 'disabled' : ''}
                           onchange="handleHiddenCheckboxToggle('${p.key}', 'hidden')"
                           class="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500 cursor-pointer">
                </td>
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

function handleRoleChangeInModal() {
    toggleWargaSelectInUserModal();
    const roleSelect = document.getElementById('user-modal-role');
    if (!roleSelect) return;

    const role = roleSelect.value;
    // Otomatis terapkan template hak akses bawaan sesuai role yang baru dipilih
    renderModalPagePermissionsTable(null, role);

    if (typeof showToast === 'function') {
        const roleNames = {
            admin: 'Super Admin',
            ketua: 'Ketua RT',
            bendahara: 'Bendahara',
            sekretaris: 'Sekretaris',
            warga: 'Warga RT'
        };
        showToast(`Hak akses disesuaikan otomatis untuk peran ${roleNames[role] || role}.`, 'info');
    }
}

function handleHiddenCheckboxToggle(pageKey, type) {
    const hiddenChk = document.getElementById(`user-perm-${pageKey}-hidden`);
    const writeChk = document.getElementById(`user-perm-${pageKey}-write`);
    const readChk = document.getElementById(`user-perm-${pageKey}-read`);

    if (type === 'hidden' && hiddenChk && hiddenChk.checked) {
        if (writeChk) writeChk.checked = false;
        if (readChk) readChk.checked = false;
    } else if ((type === 'write' || type === 'read') && hiddenChk && hiddenChk.checked) {
        hiddenChk.checked = false;
    }

    // Jika Write dicentang, otomatis Read juga aktif agar halaman bisa dibaca
    if (type === 'write' && writeChk && writeChk.checked && readChk) {
        readChk.checked = true;
    }
}

function ensurePasswordToggleInModal() {
    const pwInput = document.getElementById('user-modal-password');
    if (!pwInput || document.getElementById('toggle-user-modal-pw')) return;

    const wrapper = pwInput.parentElement;
    wrapper.classList.add('relative');
    pwInput.classList.add('pr-9');

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.id = 'toggle-user-modal-pw';
    toggleBtn.title = 'Tampilkan / Sembunyikan Password';
    toggleBtn.className = 'absolute right-2.5 bottom-2 text-slate-400 hover:text-slate-600 text-xs';
    toggleBtn.innerHTML = '<i class="fa-solid fa-eye"></i>';
    toggleBtn.onclick = function () {
        const isHidden = pwInput.type === 'password';
        pwInput.type = isHidden ? 'text' : 'password';
        toggleBtn.innerHTML = isHidden ? '<i class="fa-solid fa-eye-slash"></i>' : '<i class="fa-solid fa-eye"></i>';
    };
    wrapper.appendChild(toggleBtn);
}

function openUserModal(id = null) {
    populateWargaDropdownUserModal();
    ensurePasswordToggleInModal();

    const modal = document.getElementById('modal-user');
    const title = document.getElementById('modal-user-title');
    const usernameInput = document.getElementById('user-modal-username');
    const roleSelect = document.getElementById('user-modal-role');
    const pwInput = document.getElementById('user-modal-password');

    // Pastikan perubahan role memicu sinkronisasi checkbox otomatis
    if (roleSelect) {
        roleSelect.onchange = handleRoleChangeInModal;
    }
    if (pwInput) {
        pwInput.type = 'password';
    }

    if (id) {
        title.innerText = "Edit User & Hak Akses Halaman";
        const u = dataUsers.find(item => item.id === id);
        if (u) {
            document.getElementById('user-modal-id').value = u.id;
            ensureNameOptionExists(u.name);
            document.getElementById('user-modal-name').value = u.name;
            usernameInput.value = u.username;
            pwInput.value = u.password || '';
            roleSelect.value = u.role;
            document.getElementById('user-modal-warga').value = u.wargaId || '';

            // Lindungi username & role Super Admin utama
            const isMainAdmin = u.username.toLowerCase() === 'admin';
            usernameInput.readOnly = isMainAdmin;
            usernameInput.classList.toggle('bg-slate-200', isMainAdmin);
            usernameInput.classList.toggle('cursor-not-allowed', isMainAdmin);
            roleSelect.disabled = isMainAdmin;

            toggleWargaSelectInUserModal();
            renderModalPagePermissionsTable(u.pagePermissions, u.role);
        }
    } else {
        title.innerText = "Tambah User Login Baru";
        document.getElementById('user-modal-form').reset();
        document.getElementById('user-modal-id').value = '';

        usernameInput.readOnly = false;
        usernameInput.classList.remove('bg-slate-200', 'cursor-not-allowed');
        roleSelect.disabled = false;

        roleSelect.value = 'warga';
        toggleWargaSelectInUserModal();
        renderModalPagePermissionsTable(null, 'warga');
    }
    modal.classList.remove('hidden');
}

function closeUserModal() {
    document.getElementById('modal-user').classList.add('hidden');
}

function toggleWargaSelectInUserModal() {
    const role = document.getElementById('user-modal-role').value;
    const container = document.getElementById('user-modal-warga-container');
    if (role === 'warga') {
        container.classList.remove('hidden');
    } else {
        container.classList.add('hidden');
    }
}

function ensureNameOptionExists(nameVal) {
    const selectName = document.getElementById('user-modal-name');
    if (!selectName || selectName.tagName !== 'SELECT' || !nameVal) return;

    const exists = Array.from(selectName.options).some(opt => opt.value === nameVal);
    if (!exists) {
        const opt = document.createElement('option');
        opt.value = nameVal;
        opt.innerText = `${nameVal} (Pengurus / Akun Sistem)`;
        selectName.appendChild(opt);
    }
}

function populateWargaDropdownUserModal() {
    const selectName = document.getElementById('user-modal-name');
    if (selectName && selectName.tagName === 'SELECT') {
        const currentValue = selectName.value;
        selectName.innerHTML = '<option value="">-- Pilih Nama dari Daftar Warga / Pejabat --</option>';

        // Tambahkan opsi default pengurus/admin agar tidak terkunci jika nama belum ada di dataWarga
        const defaultOfficials = ['Super Admin', 'Ketua RT 02', 'Bendahara RT 02', 'Sekretaris RT 02'];
        defaultOfficials.forEach(official => {
            const opt = document.createElement('option');
            opt.value = official;
            opt.innerText = `${official} (Akun Jabatan)`;
            selectName.appendChild(opt);
        });

        dataWarga.forEach(w => {
            const opt = document.createElement('option');
            opt.value = w.nama;
            opt.innerText = `${w.nama} (Blok ${w.norumah})`;
            if (w.nama === currentValue) opt.selected = true;
            selectName.appendChild(opt);
        });
    }

    const selectWarga = document.getElementById('user-modal-warga');
    if (selectWarga) {
        selectWarga.innerHTML = '<option value="">-- Pilih Warga --</option>';
        dataWarga.forEach(w => {
            const opt = document.createElement('option');
            opt.value = w.id;
            opt.innerText = `${w.nama} (Blok ${w.norumah})`;
            selectWarga.appendChild(opt);
        });
    }
}

function handleUserSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('user-modal-id').value;
    const name = document.getElementById('user-modal-name').value.trim();
    const username = document.getElementById('user-modal-username').value.trim();
    const password = document.getElementById('user-modal-password').value;
    const role = document.getElementById('user-modal-role').value;
    const wargaId = role === 'warga' ? parseInt(document.getElementById('user-modal-warga').value) || null : null;

    if (!name || !username) {
        alert("Nama pengguna dan username wajib diisi!");
        return;
    }

    if (password.trim().length < 3) {
        alert("Keamanan Akun: Password minimal harus terdiri dari 3 karakter!");
        return;
    }

    const exist = dataUsers.find(u => u.username.toLowerCase() === username.toLowerCase() && u.id !== parseInt(id));
    if (exist) {
        alert("Username sudah digunakan. Silakan gunakan username lain.");
        return;
    }

    const isMainAdmin = username.toLowerCase() === 'admin';

    // Ekstrak checkbox hak akses per halaman
    const userPagePermissions = {};
    appPagesList.forEach(p => {
        const writeVal = document.getElementById(`user-perm-${p.key}-write`) ? document.getElementById(`user-perm-${p.key}-write`).checked : false;
        const readVal = document.getElementById(`user-perm-${p.key}-read`) ? document.getElementById(`user-perm-${p.key}-read`).checked : false;
        const hiddenVal = document.getElementById(`user-perm-${p.key}-hidden`) ? document.getElementById(`user-perm-${p.key}-hidden`).checked : false;

        if (isMainAdmin && p.key === 'pengaturan') {
            userPagePermissions[p.key] = { write: true, read: true, hidden: false };
        } else {
            userPagePermissions[p.key] = {
                write: writeVal,
                read: readVal,
                hidden: hiddenVal
            };
        }
    });

    if (id) {
        const idx = dataUsers.findIndex(u => u.id === parseInt(id));
        if (idx !== -1) {
            const safeUsername = dataUsers[idx].username.toLowerCase() === 'admin' ? 'admin' : username;
            const safeRole = safeUsername === 'admin' ? 'admin' : role;

            dataUsers[idx] = {
                id: parseInt(id),
                name,
                username: safeUsername,
                password,
                role: safeRole,
                wargaId,
                pagePermissions: userPagePermissions
            };
            if (currentUser && currentUser.id === parseInt(id)) {
                currentUser = dataUsers[idx];
            }
            logUserActivity('Edit Akun & RBAC', `Memperbarui data dan hak akses user "${safeUsername}" (${name}).`);
        }
    } else {
        const newUser = {
            id: Date.now(),
            name,
            username,
            password,
            role,
            wargaId,
            pagePermissions: userPagePermissions
        };
        dataUsers.push(newUser);
        logUserActivity('Tambah User Baru', `Menambahkan akun login "${username}" (${name}) sebagai ${role.toUpperCase()}.`);
    }

    saveState();
    renderUsersTable();
    closeUserModal();
    applyRolePermissions();
    showToast('Data user & Pengaturan Hak Akses Halaman berhasil disimpan!');
}

function deleteUser(id) {
    const u = dataUsers.find(item => item.id === id);
    if (!u) return;

    if (u.username.toLowerCase() === 'admin') {
        alert("User Super Admin utama tidak dapat dihapus!");
        return;
    }

    if (currentUser && currentUser.id === id) {
        alert("Anda tidak dapat menghapus akun yang sedang Anda gunakan untuk login!");
        return;
    }

    if (confirm(`Apakah Anda yakin ingin menghapus user login "${u.name}" (${u.username})?`)) {
        dataUsers = dataUsers.filter(item => item.id !== id);
        saveState();
        logUserActivity('Hapus User', `Menghapus akun login "${u.username}" (${u.name}).`);
        renderUsersTable();
        showToast('User login berhasil dihapus.');
    }
}

// ==================== PENERAPAN HAK AKSES (RBAC ENFORCEMENT) ====================
function getUserPagePermission(pageKey) {
    if (!currentUser) return { write: false, read: false, hidden: true };

    if (currentUser.username && currentUser.username.toLowerCase() === 'admin') {
        return { write: true, read: true, hidden: false };
    }

    const latestUser = Array.isArray(dataUsers)
        ? dataUsers.find(u => u.id === currentUser.id) || currentUser
        : currentUser;

    if (latestUser.pagePermissions && latestUser.pagePermissions[pageKey]) {
        const p = latestUser.pagePermissions[pageKey];
        if (p.hidden || (!p.write && !p.read)) {
            return { write: false, read: false, hidden: true };
        }
        return {
            write: Boolean(p.write),
            read: Boolean(p.read || p.write),
            hidden: false
        };
    }

    const defaultPerms = typeof getDefaultPermissionsForRole === 'function'
        ? getDefaultPermissionsForRole(latestUser.role)
        : {};
    return defaultPerms[pageKey] || { write: false, read: false, hidden: true };
}

function guardWritePermission(pageKey, customMsg = null) {
    if (!currentUser) return false;
    if (!canWritePage(pageKey)) {
        const msg = customMsg || 'Akses ditolak: Akun Anda hanya memiliki izin baca (Read-Only) pada halaman ini.';
        if (typeof showToast === 'function') {
            showToast(msg, 'error');
        } else {
            alert(msg);
        }
        return false;
    }
    return true;
}

function canWritePage(pageKey) {
    const perm = getUserPagePermission(pageKey);
    return Boolean(!perm.hidden && perm.write);
}

function canReadPage(pageKey) {
    const perm = getUserPagePermission(pageKey);
    return Boolean(!perm.hidden && (perm.read || perm.write));
}

function applyPageWriteReadMode(tabId) {
    const viewEl = document.getElementById(`view-${tabId}`);
    if (!viewEl) return;

    const writable = canWritePage(tabId);

    // 1. Elemen bertanda khusus write-only
    viewEl.querySelectorAll('[data-write-only="true"]').forEach(el => {
        el.classList.toggle('hidden', !writable);
    });

    // 2. Pengaturan spesifik per halaman berdasarkan status Write vs Read-Only
    if (tabId === 'kas') {
        const formMutasiCard = document.getElementById('form-mutasi-card');
        if (formMutasiCard) formMutasiCard.classList.toggle('hidden', !writable);
    }

    if (tabId === 'iuran') {
        viewEl.querySelectorAll('button[onclick*="createNewYearData"], button[onclick*="openIuranPesertaModal"]').forEach(btn => {
            btn.classList.toggle('hidden', !writable);
        });
        viewEl.querySelectorAll('input.month-input').forEach(inp => {
            inp.disabled = !writable;
            inp.classList.toggle('bg-slate-100', !writable);
            inp.classList.toggle('text-slate-500', !writable);
            inp.classList.toggle('cursor-not-allowed', !writable);
        });
    }

    if (tabId === 'arisan') {
        viewEl.querySelectorAll('button[onclick*="openArisanPesertaModal"]').forEach(btn => {
            btn.classList.toggle('hidden', !writable);
        });
        viewEl.querySelectorAll('input.month-input').forEach(inp => {
            inp.disabled = !writable;
            inp.classList.toggle('bg-slate-100', !writable);
            inp.classList.toggle('text-slate-500', !writable);
            inp.classList.toggle('cursor-not-allowed', !writable);
        });
    }

    if (tabId === 'pengaduan') {
        viewEl.querySelectorAll('button[onclick*="togglePengaduanForm"]').forEach(btn => {
            btn.classList.toggle('hidden', !writable);
        });
        if (!writable) {
            const formCard = document.getElementById('pengaduan-form-card');
            if (formCard) formCard.classList.add('hidden');
        }
    }

    if (tabId === 'kegiatan') {
        const isAdminRole = typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin';
        viewEl.querySelectorAll('button[onclick*="openAcaraModal"], button[onclick*="openKegiatanModal"]').forEach(btn => {
            btn.classList.toggle('hidden', !writable);
        });
        viewEl.querySelectorAll('button[onclick*="hapusAcaraKegiatan"]').forEach(btn => {
            btn.classList.toggle('hidden', !isAdminRole);
        });
        const sepHapus = document.getElementById('separator-hapus-acara');
        if (sepHapus) {
            sepHapus.classList.toggle('hidden', !isAdminRole);
        }
    }

    if (tabId === 'surat') {
        const formPanel = viewEl.querySelector('#surat-warga-select')?.closest('.bg-white');
        if (formPanel) {
            formPanel.querySelectorAll('select, input, textarea, button[onclick*="generateSuratPreview"]').forEach(ctrl => {
                ctrl.disabled = !writable;
                ctrl.classList.toggle('opacity-60', !writable);
                ctrl.classList.toggle('cursor-not-allowed', !writable);
            });
        }
    }

    if (tabId === 'pengaturan') {
        viewEl.querySelectorAll('button[onclick*="openUserModal"], button[onclick*="saveGeneralSettings"], button[onclick*="resetDataToDefault"], button[onclick*="clearActivityLogs"]').forEach(btn => {
            btn.classList.toggle('hidden', !writable);
        });
        viewEl.querySelectorAll('#setting-wilayah, #setting-rt, #setting-ketua').forEach(inp => {
            inp.disabled = !writable;
        });
    }
}

function applyRolePermissions() {
    const nameDisplay = document.getElementById('current-user-name');
    const roleDisplay = document.getElementById('current-user-role-title');
    const badge = document.getElementById('current-user-role-badge');

    const roleLabels = {
        admin: 'Super Admin',
        ketua: 'Ketua RT 02 / RW 02',
        bendahara: 'Bendahara RT',
        sekretaris: 'Sekretaris RT',
        warga: 'Warga RT'
    };

    if (currentUser) {
        if (nameDisplay) nameDisplay.innerText = currentUser.name;
        if (roleDisplay) roleDisplay.innerText = roleLabels[currentUser.role] || currentUser.role;
        if (badge) {
            badge.innerText = currentUser.role.toUpperCase();
            badge.className = `px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                currentUser.role === 'admin' ? 'bg-rose-500 text-white' :
                currentUser.role === 'ketua' ? 'bg-sky-500 text-white' :
                currentUser.role === 'bendahara' ? 'bg-emerald-500 text-white' :
                currentUser.role === 'sekretaris' ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-white'
            }`;
        }
    }

    const pagesMap = {
        'nav-dashboard': 'dashboard',
        'nav-warga': 'warga',
        'nav-kk': 'kk',
        'nav-surat': 'surat',
        'nav-kas': 'kas',
        'nav-iuran': 'iuran',
        'nav-arisan': 'arisan',
        'nav-pengaduan': 'pengaduan',
        'nav-informasi': 'informasi',
        'nav-kegiatan': 'kegiatan',
        'nav-laporan-kas': 'laporan-kas',
        'nav-pengaturan': 'pengaturan'
    };

    let firstVisibleTab = null;

    Object.keys(pagesMap).forEach(navId => {
        const pageKey = pagesMap[navId];
        const el = document.getElementById(navId);
        const pagePerm = getUserPagePermission(pageKey);

        if (el) {
            if (pagePerm.hidden) {
                el.classList.add('hidden');
            } else {
                el.classList.remove('hidden');
                if (!firstVisibleTab) firstVisibleTab = pageKey;
            }
        }
    });

    if (typeof updateTopbarWargaActions === 'function') {
        updateTopbarWargaActions();
    }

    if (typeof renderWargaTable === 'function') renderWargaTable();
    if (typeof renderJurnal === 'function') renderJurnal();
    if (typeof renderIuranTable === 'function') renderIuranTable();
    if (typeof renderDashboardIuranPreview === 'function') renderDashboardIuranPreview();
    if (typeof renderArisanTable === 'function') renderArisanTable();
    if (typeof renderDashboardArisanPreview === 'function') renderDashboardArisanPreview();
    if (typeof renderPengaduanList === 'function') renderPengaduanList();
    if (typeof renderDashboardPengaduanProses === 'function') renderDashboardPengaduanProses();
    if (typeof renderKegiatanData === 'function') renderKegiatanData();
    if (typeof renderUsersTable === 'function') renderUsersTable();
    renderActivityLogsPanel();

    const currentActiveView = Array.from(document.querySelectorAll('.tab-content')).find(el => !el.classList.contains('hidden'));
    const activeTabId = currentActiveView ? currentActiveView.id.replace(/^view-/, '') : null;
    const activeTabPerm = activeTabId ? getUserPagePermission(activeTabId) : null;

    if (activeTabId && activeTabPerm && !activeTabPerm.hidden) {
        switchTab(activeTabId);
    } else {
        const dashPerm = getUserPagePermission('dashboard');
        const targetInitialTab = !dashPerm.hidden ? 'dashboard' : (firstVisibleTab || 'dashboard');
        switchTab(targetInitialTab);
    }
}

function renderRolePermissionsOverviewTable() {
    const tbody = document.getElementById('role-permissions-table-body');
    if (!tbody) return;

    let html = '';
    appPagesList.forEach(p => {
        html += `
            <tr class="hover:bg-slate-50 transition border-b border-slate-100 text-xs">
                <td class="py-3 px-4 font-bold text-slate-800">${p.label}</td>
                ${['admin', 'ketua', 'bendahara', 'sekretaris', 'warga'].map(r => {
                    const defaultPerm = getDefaultPermissionsForRole(r)[p.key] || { write: false, read: false, hidden: true };
                    let statusStr = [];
                    if (defaultPerm.write) statusStr.push('<span class="text-sky-600 font-bold">Write</span>');
                    if (defaultPerm.read) statusStr.push('<span class="text-amber-600 font-bold">Read</span>');
                    if (defaultPerm.hidden) statusStr.push('<span class="text-rose-500 font-semibold">Hidden</span>');

                    return `
                        <td class="py-3 px-4 text-center">
                            ${statusStr.join(' + ') || '-'}
                        </td>
                    `;
                }).join('')}
            </tr>
        `;
    });

    tbody.innerHTML = html;
}

// ==================== FITUR GANTI PASSWORD MANDIRI ====================
function bukaModalGantiPassword() {
    if (!currentUser) return;
    
    const oldPass = prompt("Masukkan kata sandi lama Anda:");
    if (oldPass === null) return;

    if (oldPass !== currentUser.password) {
        alert("Kata sandi lama salah!");
        return;
    }

    const newPass = prompt("Masukkan kata sandi baru (minimal 3 karakter):");
    if (newPass === null) return;

    if (newPass.trim().length < 3) {
        alert("Kata sandi baru minimal harus terdiri dari 3 karakter!");
        return;
    }

    // Perbarui password di objek user aktif dan di dataUsers
    currentUser.password = newPass.trim();
    
    const userIndex = dataUsers.findIndex(u => u.id === currentUser.id);
    if (userIndex !== -1) {
        dataUsers[userIndex].password = currentUser.password;
    }

    saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Ganti Password', `Pengguna "${currentUser.username}" berhasil memperbarui kata sandi mandiri.`);
    }
    
    if (typeof showToast === 'function') {
        showToast("Kata sandi berhasil diperbarui!");
    } else {
        alert("Kata sandi berhasil diperbarui!");
    }
}