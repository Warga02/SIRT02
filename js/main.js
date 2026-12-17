let chartAgeInstance = null;
let chartGenderInstance = null;

window.onload = function() {
    applyAppSettings();
    saveState();
    
    if (!currentUser) {
        showLoginScreen();
    } else {
        showMainApp();
        if (window.AndroidNative && typeof window.AndroidNative.syncUserRole === 'function') {
            window.AndroidNative.syncUserRole(currentUser.role || '');
        }
    }

    setTanggalOtomatis();
    renderDashboardStats();
    renderWargaTable();
    renderKKList();
    renderJurnal();
    renderIuranTable();
    renderArisanTable();
    renderPengaduanList();
    renderDashboardPengaduanProses();
    if (typeof renderDashboardInformasiList === 'function') {
        renderDashboardInformasiList();
    }
    if (typeof renderInformasiList === 'function') renderInformasiList();
    if (typeof renderDashboardInformasiList === 'function') renderDashboardInformasiList();
    renderUsersTable();
    populateDropdowns();
    if (typeof initLaporanKegiatanModule === 'function') {
    initLaporanKegiatanModule();
    }
    initCharts();
    setupSidebarMobile();
    initSidebarAutoHide();
    if (typeof syncAndRenderFromSupabase === 'function') {
        syncAndRenderFromSupabase();
    }
};

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    
    const isSuccess = type === 'success';
    const isInfo = type === 'info';
    const bgColor = isSuccess ? 'bg-slate-900 border-emerald-500' : isInfo ? 'bg-slate-900 border-sky-500' : 'bg-red-900 border-red-500';
    const icon = isSuccess ? 'fa-circle-check text-emerald-400' : isInfo ? 'fa-circle-info text-sky-400' : 'fa-circle-exclamation text-red-400';
    
    toast.className = `flex items-center gap-3 ${bgColor} border-l-4 text-white text-xs px-4 py-3 rounded-xl shadow-xl transition-all duration-300 transform translate-y-2 opacity-0 pointer-events-auto`;
    toast.innerHTML = `
        <i class="fa-solid ${icon} text-base"></i>
        <span class="font-medium">${message}</span>
    `;

    container.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.remove('translate-y-2', 'opacity-0');
    });

    setTimeout(() => {
        toast.classList.add('opacity-0', 'translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function formatRupiah(val) {
    if (!val || val === 0) return '-';
    return 'Rp ' + Number(val).toLocaleString('id-ID');
}

function setTanggalOtomatis() {
    const el = document.getElementById('tx-tanggal');
    if (el) el.value = new Date().toISOString().split('T')[0];
}

function switchTab(tabId) {
    try {
        if (typeof getUserPagePermission === 'function' && currentUser) {
            const perm = getUserPagePermission(tabId);
            if (perm.hidden) {
                if (typeof showToast === 'function') {
                    showToast('Akses ditolak: Halaman ini disembunyikan untuk akun Anda.', 'error');
                }
                return;
            }
        }
        document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('bg-sky-600', 'text-white');
            btn.classList.add('text-slate-400');
        });

        const targetView = document.getElementById(`view-${tabId}`);
        if (targetView) {
            targetView.classList.remove('hidden');
        } else {
            console.warn('View not found:', tabId);
        }

        const activeNav = document.getElementById(`nav-${tabId}`);
        if (activeNav) {
            activeNav.classList.add('bg-sky-600', 'text-white');
            activeNav.classList.remove('text-slate-400');
        }

        // === TAMBAHKAN PEMANGGILAN INI AGAR TAB PENGADUAN LANGSUNG MERENDER DATA ===
        if (tabId === 'pengaduan' && typeof renderPengaduanList === 'function') {
            renderPengaduanList();
        }
        if (tabId === 'informasi' && typeof renderInformasiList === 'function') {
            renderInformasiList();
        }
        if (tabId === 'surat' && typeof renderArsipSuratList === 'function') {
            renderArsipSuratList();
        }
        if (tabId === 'laporan-kas' && typeof renderLaporanKas === 'function') {
            renderLaporanKas();
        }
        if (tabId === 'pengaturan' && typeof renderAutoBackupStatusUI === 'function') {
            renderAutoBackupStatusUI();
        }

    } catch (err) {
        console.error('Error in switchTab:', err);
    }

    const titles = {
        dashboard: 'Dashboard Statistik',
        warga: 'Manajemen Data Warga RT',
        kk: 'Pengelompokan Kartu Keluarga (KK)',
        surat: 'Generator Surat Pengantar RT',
        kas: 'Transparansi Kas RT',
        iuran: 'Iuran RT',
        arisan: 'Arisan RT',
        pengaduan: 'Laporan & Pengaduan Warga',
        informasi: 'Informasi & Pengumuman Warga',
        pengaturan: 'Pengaturan Sistem & User Management',
        kegiatan: 'Laporan Kegiatan & Donasi Acara',
        'laporan-kas': 'Laporan Pertanggungjawaban Kas RT'
    };
    document.getElementById('page-title').innerText = titles[tabId] || 'Sistem Informasi RT';

    if (typeof updateTopbarWargaActions === 'function') {
        updateTopbarWargaActions();
    }

    if (typeof applyPageWriteReadMode === 'function') {
        applyPageWriteReadMode(tabId);
    }

    if (window.innerWidth < 768) {
        closeMobileDrawer();
    }
    hideSidebarLeft();
}

function closeMobileDrawer() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('mobile-sidebar-backdrop');
    if (sidebar && window.innerWidth < 768) {
        sidebar.classList.add('-translate-x-full');
    }
    if (backdrop) {
        backdrop.classList.add('hidden');
    }
}

function openMobileDrawer() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('mobile-sidebar-backdrop');
    if (sidebar) {
        sidebar.classList.remove('-translate-x-full');
    }
    if (backdrop && window.innerWidth < 768) {
        backdrop.classList.remove('hidden');
    }
}

function setupSidebarMobile() {
    const btnOpen = document.getElementById('open-sidebar-btn');
    const btnClose = document.getElementById('close-sidebar-btn');
    const backdrop = document.getElementById('mobile-sidebar-backdrop');
    if (btnOpen) {
        btnOpen.addEventListener('click', (e) => {
            e.stopPropagation();
            openMobileDrawer();
        });
    }
    if (btnClose) {
        btnClose.addEventListener('click', (e) => {
            e.stopPropagation();
            closeMobileDrawer();
        });
    }
    if (backdrop) {
        backdrop.addEventListener('click', () => {
            closeMobileDrawer();
        });
    }
    window.addEventListener('resize', () => {
        if (window.innerWidth >= 768 && backdrop) {
            backdrop.classList.add('hidden');
        }
    });
}

function populateDropdowns() {
    const selectSurat = document.getElementById('surat-warga-select');
    const selectArisanModal = document.getElementById('arisan-modal-warga-select');

    if (selectSurat) selectSurat.innerHTML = '<option value="">-- Pilih Warga --</option>';
    if (selectArisanModal) selectArisanModal.innerHTML = '<option value="">-- Pilih Warga Dari Data --</option>';

    dataWarga.forEach(w => {
        if (selectSurat) {
            const optSurat = document.createElement('option');
            optSurat.value = w.id;
            optSurat.innerText = `${w.nama} (Blok ${w.norumah})`;
            selectSurat.appendChild(optSurat);
        }

        if (selectArisanModal) {
            const isArisan = dataArisanMatrix.some(a => a.wargaId === w.id);
            if (!isArisan) {
                const optArisan = document.createElement('option');
                optArisan.value = w.id;
                optArisan.innerText = `${w.nama} (Blok ${w.norumah})`;
                selectArisanModal.appendChild(optArisan);
            }
        }
    });
}

// DASHBOARD STATS & CHARTS
function renderDashboardStats() {
    const elTW = document.getElementById('stat-total-warga');
    const elTK = document.getElementById('stat-total-kk');
    const elTA = document.getElementById('stat-total-arisan');

    if (elTW) elTW.innerText = dataWarga.length;
    if (elTK) {
        const uniqueKK = new Set(dataWarga.map(w => w.kk)).size;
        elTK.innerText = uniqueKK;
    }
    if (elTA) elTA.innerText = dataArisanMatrix.length;

    renderDashboardIuranPreview();
    renderDashboardArisanPreview();
    if (typeof renderDashboardArisanGiliran === 'function') {
        renderDashboardArisanGiliran();
    }
    renderDashboardPengaduanProses();
    if (typeof renderJurnal === 'function') {
        renderJurnal();
    }
}

function initCharts() {
    const ctxAgeEl = document.getElementById('chartAge');
    const ctxGenderEl = document.getElementById('chartGender');

    if (!ctxAgeEl || !ctxGenderEl) return;

    const ctxAge = ctxAgeEl.getContext('2d');
    chartAgeInstance = new Chart(ctxAge, {
        type: 'bar',
        data: {
            labels: ['0-17 Thn (Anak)', '18-35 Thn (Pemuda)', '36-55 Thn (Dewasa)', '55+ Thn (Lansia)'],
            datasets: [{
                label: 'Jumlah Warga',
                data: [1, 2, 2, 0],
                backgroundColor: ['#38bdf8', '#0284c7', '#0369a1', '#075985'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1 } }
            }
        }
    });

    const ctxGender = ctxGenderEl.getContext('2d');
    chartGenderInstance = new Chart(ctxGender, {
        type: 'doughnut',
        data: {
            labels: ['Laki-laki', 'Perempuan'],
            datasets: [{
                data: [
                    dataWarga.filter(w => w.gender === 'Laki-laki').length,
                    dataWarga.filter(w => w.gender === 'Perempuan').length
                ],
                backgroundColor: ['#0284c7', '#ec4899']
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
}

function updateCharts() {
    if (chartGenderInstance) {
        chartGenderInstance.data.datasets[0].data = [
            dataWarga.filter(w => w.gender === 'Laki-laki').length,
            dataWarga.filter(w => w.gender === 'Perempuan').length
        ];
        chartGenderInstance.update();
    }
}


// Helper Unduh CSV dengan Blob (Support UTF-8 BOM untuk Excel)
function downloadCSVFile(filename, csvString) {
    const blob = new Blob(["\ufeff" + csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function parseCSVRows(csvText) {
    const cleanText = String(csvText || '').replace(/^\uFEFF/, '');
    const lines = cleanText
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0);

    return lines.map(line => {
        const result = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            const nextChar = line[i + 1];

            if (char === '"') {
                if (inQuotes && nextChar === '"') {
                    current += '"';
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if ((char === ',' || char === ';') && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        return result.map(val => val.replace(/^'(.*)'$/, '$1').trim());
    });
}

function exportToCSV() {
    if (!dataWarga || dataWarga.length === 0) {
        alert("Tidak ada data warga untuk diexport.");
        return;
    }

    let csvContent = "ID,NIK,No KK,Nama,TTL,Gender,Agama,Pekerjaan,No Rumah,Status Tinggal,No HP,Bansos,Gol Darah,Status Hubungan KK\n";

    dataWarga.forEach(w => {
        const row = [
            w.id,
            `'${w.nik || ''}'`,
            `'${w.kk || ''}'`,
            `"${(w.nama || '').replace(/"/g, '""')}"`,
            `"${(w.ttl || '').replace(/"/g, '""')}"`,
            `"${w.gender || ''}"`,
            `"${w.agama || ''}"`,
            `"${(w.pekerjaan || '').replace(/"/g, '""')}"`,
            `"${w.norumah || ''}"`,
            `"${w.statustinggal || ''}"`,
            `'${w.hp || ''}'`,
            `"${w.bansos || ''}"`,
            `"${w.goldarah || ''}"`,
            `"${(w.hubunganKK || '').replace(/"/g, '""')}"`
        ].join(",");
        csvContent += row + "\n";
    });

    downloadCSVFile("Data_Warga_RT02_RW02.csv", csvContent);
    showToast("File CSV Data Warga berhasil diunduh!");
}

function exportArisanExcel() {
    if (!dataArisanMatrix || dataArisanMatrix.length === 0) {
        alert("Tidak ada data arisan untuk diexport.");
        return;
    }

    const yearFilter = document.getElementById('arisan-filter-tahun')?.value || new Date().getFullYear();
    let csvContent = `Data Matriks Arisan Warga RT 02 - Tahun ${yearFilter}\n\n`;
    csvContent += "No,Nama Warga,Nominal Bulanan (Rp),Jan,Feb,Mar,Apr,Mei,Jun,Jul,Agu,Sep,Okt,Nov,Des\n";

    dataArisanMatrix.forEach((m, idx) => {
        const w = dataWarga.find(item => item.id === m.wargaId);
        const nama = w ? w.nama : `Warga ID ${m.wargaId}`;
        const row = [
            idx + 1,
            `"${nama.replace(/"/g, '""')}"`,
            m.nominal || 5000,
            `"${m.months?.jan || ''}"`,
            `"${m.months?.feb || ''}"`,
            `"${m.months?.mar || ''}"`,
            `"${m.months?.apr || ''}"`,
            `"${m.months?.mei || ''}"`,
            `"${m.months?.jun || ''}"`,
            `"${m.months?.jul || ''}"`,
            `"${m.months?.agu || ''}"`,
            `"${m.months?.sep || ''}"`,
            `"${m.months?.okt || ''}"`,
            `"${m.months?.nov || ''}"`,
            `"${m.months?.des || ''}"`
        ].join(",");
        csvContent += row + "\n";
    });

    downloadCSVFile(`Matriks_Arisan_RT02_${yearFilter}.csv`, csvContent);
    showToast("File Excel/CSV Matriks Arisan berhasil diunduh!");
}


let _resetDataCountdownTimer = null;
let _resetDataSecondsLeft = 0;

function cancelResetDataCountdown() {
    if (_resetDataCountdownTimer) {
        clearInterval(_resetDataCountdownTimer);
        _resetDataCountdownTimer = null;
    }
    _resetDataSecondsLeft = 0;
    const btn = document.getElementById('btn-reset-data');
    const lbl = document.getElementById('label-reset-data');
    const icon = document.getElementById('icon-reset-data');
    const cancelBtn = document.getElementById('btn-cancel-reset-data');
    if (btn) {
        btn.disabled = false;
        btn.classList.remove('bg-rose-600', 'text-white', 'border-rose-700');
        btn.classList.add('bg-rose-50', 'text-rose-600', 'border-rose-200');
    }
    if (icon) icon.className = 'fa-solid fa-trash-can';
    if (lbl) lbl.textContent = 'Reset Data';
    if (cancelBtn) cancelBtn.classList.add('hidden');
}

async function executeFullDataWipe() {
    const btn = document.getElementById('btn-reset-data');
    const lbl = document.getElementById('label-reset-data');
    const icon = document.getElementById('icon-reset-data');
    const cancelBtn = document.getElementById('btn-cancel-reset-data');
    if (btn) btn.disabled = true;
    if (cancelBtn) cancelBtn.classList.add('hidden');
    if (icon) icon.className = 'fa-solid fa-spinner fa-spin';
    if (lbl) lbl.textContent = 'Menghapus semua data...';

    // 1. Hapus semua data di Supabase jika koneksi aktif
    if (typeof initSupabaseClient === 'function') {
        const client = initSupabaseClient();
        if (client) {
            try {
                await Promise.all([
                    client.from('iuran_bulanan').delete().neq('id', -1),
                    client.from('arisan_bulanan').delete().neq('id', -1),
                    client.from('jurnal_kas').delete().neq('id', '__none__'),
                    client.from('surat_arsip').delete().neq('id', '__none__'),
                    client.from('kegiatan_laporan').delete().neq('id', '__none__'),
                    client.from('pengaduan').delete().neq('id', -1),
                    client.from('informasi').delete().neq('id', -1),
                    client.from('warga').delete().neq('id', -1),
                    client.from('app_settings').delete().neq('setting_key', '__none__')
                ]);
            } catch (err) {
                console.warn('Gagal menghapus data di Supabase:', err);
            }
        }
    }

    // 2. Hapus seluruh key rt_* di localStorage (kecuali rt_users & rt_current_user agar admin tetap bisa login)
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('rt_') && k !== 'rt_users' && k !== 'rt_current_user') {
            keysToRemove.push(k);
        }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));

    // 3. Set state seluruh modul menjadi kosong bersih []
    dataWarga = [];
    jurnalKas = [];
    dataIuranMatrix = [];
    dataArisanMatrix = [];
    dataPengaduan = [];
    dataInformasi = [];
    dataSuratArchive = [];

    localStorage.setItem('rt_warga', JSON.stringify([]));
    localStorage.setItem('rt_jurnal_kas', JSON.stringify([]));
    localStorage.setItem('rt_iuran_matrix', JSON.stringify([]));
    localStorage.setItem('rt_iuran_matrix_2026', JSON.stringify([]));
    localStorage.setItem('rt_kaleng_sosial_2026', JSON.stringify({ jan: 0, feb: 0, mar: 0, apr: 0, mei: 0, jun: 0, jul: 0, agu: 0, sep: 0, okt: 0, nov: 0, des: 0 }));
    localStorage.setItem('rt_arisan_matrix', JSON.stringify([]));
    localStorage.setItem('rt_arisan_matrix_2026', JSON.stringify([]));
    localStorage.setItem('rt_pengaduan', JSON.stringify([]));
    localStorage.setItem('rt_informasi', JSON.stringify([]));
    localStorage.setItem('rt_surat_archive', JSON.stringify([]));
    localStorage.setItem('rt_kegiatan_data', JSON.stringify({}));
    localStorage.setItem('rt_acara_list', JSON.stringify([]));
    localStorage.setItem('rt_acara_panitia', JSON.stringify({}));
    localStorage.setItem('rt_activity_logs', JSON.stringify([]));

    if (typeof showToast === 'function') {
        showToast('Semua data berhasil dihapus bersih!');
    }
    setTimeout(() => {
        location.reload();
    }, 350);
}

function closeResetApprovalModal() {
    const modal = document.getElementById('modal-reset-data-approval');
    if (modal) modal.remove();
}

function startResetDataCountdownAfterApproval() {
    if (_resetDataCountdownTimer) return;

    _resetDataSecondsLeft = 5;
    const btn = document.getElementById('btn-reset-data');
    const lbl = document.getElementById('label-reset-data');
    const icon = document.getElementById('icon-reset-data');
    const cancelBtn = document.getElementById('btn-cancel-reset-data');

    if (btn) {
        btn.classList.remove('bg-rose-50', 'text-rose-600', 'border-rose-200');
        btn.classList.add('bg-rose-600', 'text-white', 'border-rose-700');
    }
    if (icon) icon.className = 'fa-solid fa-hourglass-half fa-spin';
    if (lbl) lbl.textContent = `Menghapus semua data dalam ${_resetDataSecondsLeft} detik...`;
    if (cancelBtn) cancelBtn.classList.remove('hidden');

    _resetDataCountdownTimer = setInterval(() => {
        _resetDataSecondsLeft -= 1;
        if (_resetDataSecondsLeft > 0) {
            if (lbl) lbl.textContent = `Menghapus semua data dalam ${_resetDataSecondsLeft} detik...`;
        } else {
            clearInterval(_resetDataCountdownTimer);
            _resetDataCountdownTimer = null;
            executeFullDataWipe();
        }
    }, 1000);
}

function openResetDataApprovalModal() {
    closeResetApprovalModal();

    const modal = document.createElement('div');
    modal.id = 'modal-reset-data-approval';
    modal.className = 'fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[999999] flex items-center justify-center p-4';
    modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-rose-100">
            <div class="p-4 border-b border-rose-100 flex justify-between items-center bg-rose-50">
                <h3 class="font-bold text-rose-900 text-sm flex items-center gap-2">
                    <i class="fa-solid fa-triangle-exclamation text-rose-600 text-base"></i>
                    <span>Persetujuan Reset Seluruh Data</span>
                </h3>
                <button type="button" id="btn-close-reset-approval" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>

            <div class="p-5 space-y-4 text-xs">
                <p class="font-bold text-slate-800 text-sm">Apakah Anda menyetujui penghapusan seluruh data sistem?</p>
                <p class="text-slate-600 leading-relaxed">
                    Setelah Anda menekan <strong>Setujui &amp; Mulai (5 Detik)</strong>, sistem akan menjalankan hitung mundur <strong>5 detik</strong> dan menghapus permanen seluruh data warga, kas RT, iuran, arisan, surat, pengaduan, informasi, laporan kegiatan, serta data di Supabase (jika terhubung).
                </p>

                <div class="bg-rose-50/80 border border-rose-200 rounded-xl p-3 text-rose-800 font-medium">
                    Tindakan ini tidak dapat dibatalkan setelah hitungan mundur selesai.
                </div>

                <div class="pt-2 flex justify-end gap-2 border-t border-slate-100">
                    <button type="button" id="btn-reject-reset-approval" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition cursor-pointer">
                        Tolak / Batal
                    </button>
                    <button type="button" id="btn-approve-reset-data" class="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer">
                        <i class="fa-solid fa-check"></i>
                        <span>Setujui &amp; Mulai (5 Detik)</span>
                    </button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modal);

    const handleReject = () => {
        closeResetApprovalModal();
        if (typeof showToast === 'function') {
            showToast('Reset data dibatalkan. Tidak ada data yang dihapus.', 'info');
        }
    };

    const closeBtn = document.getElementById('btn-close-reset-approval');
    const rejectBtn = document.getElementById('btn-reject-reset-approval');
    const approveBtn = document.getElementById('btn-approve-reset-data');

    if (closeBtn) closeBtn.addEventListener('click', handleReject);
    if (rejectBtn) rejectBtn.addEventListener('click', handleReject);
    if (approveBtn) {
        approveBtn.addEventListener('click', () => {
            closeResetApprovalModal();
            if (typeof showToast === 'function') {
                showToast('Persetujuan diberikan. Hitung mundur 5 detik dimulai...', 'info');
            }
            startResetDataCountdownAfterApproval();
        });
    }
}

function resetDataToDefault() {
    if (_resetDataCountdownTimer) return;
    openResetDataApprovalModal();
}

function saveGeneralSettings() {
    const wilayahInput = document.getElementById('setting-wilayah');
    const ketuaInput = document.getElementById('setting-ketua');
    
    if (!wilayahInput || !ketuaInput) return;
    
    const wilayah = wilayahInput.value.trim();
    const ketua = ketuaInput.value.trim();

    if (!wilayah || !ketua) {
        alert('Nama wilayah dan ketua RT tidak boleh kosong!');
        return;
    }

    const appSettings = {
        wilayah: wilayah,
        ketuaRT: ketua
    };

    localStorage.setItem('rt_app_settings', JSON.stringify(appSettings));
    applyAppSettings();

    if (typeof showToast === 'function') {
        showToast('Pengaturan Wilayah & Ketua RT berhasil disimpan dan disinkronkan!');
    }
}

function renderDashboardArisanPreview() {
    const tbody = document.getElementById('dashboard-arisan-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    if (!dataArisanMatrix || dataArisanMatrix.length === 0) {
        tbody.innerHTML = `<tr><td colspan="15" class="text-center py-6 text-slate-400 text-xs">Belum ada peserta arisan terdaftar.</td></tr>`;
        return;
    }

    const canEditArisan = typeof canWritePage === 'function'
        ? canWritePage('arisan')
        : Boolean(currentUser && ['admin', 'ketua', 'bendahara'].includes(currentUser.role));

    dataArisanMatrix.slice(0, 10).forEach((userState, index) => {
        const warga = dataWarga.find(w => w.id === userState.wargaId);
        if (!warga) return;

        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100";

        let htmlBulanan = '';
        bulanList.forEach((bln) => {
            const valInput = userState.months ? (userState.months[bln] || '') : '';
            htmlBulanan += `
                <td class="text-center py-2 px-1">
                    <input type="text" 
                        class="month-input arisan-input" 
                        data-val="${valInput}" 
                        value="${valInput}" 
                        maxlength="5"
                        ${!canEditArisan ? 'disabled bg-slate-100 text-slate-500 cursor-not-allowed' : ''}
                        onchange="updateBulanArisanInput(${warga.id}, '${bln}', this)">
                </td>
            `;
        });

        tr.innerHTML = `
            <td class="py-3 px-2 text-center text-slate-500 font-medium">${index + 1}</td>
            <td class="py-3 px-3 font-bold text-slate-900">${warga.nama}</td>
            <td class="py-3 px-2 text-center font-semibold text-amber-700">Rp ${(userState.nominal || 5000).toLocaleString('id-ID')}</td>
            ${htmlBulanan}
        `;
        tbody.appendChild(tr);
    });
}

function renderPengaduanList() {
    const container = document.getElementById('pengaduan-list-container');
    if (!container) return;
    container.innerHTML = '';

    const canManagePengaduan = typeof canWritePage === 'function'
        ? (canWritePage('pengaduan') && currentUser && currentUser.role !== 'warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));
    const listData = typeof dataPengaduan !== 'undefined' ? dataPengaduan : [];

    listData.forEach(p => {
        const card = document.createElement('div');
        card.className = "bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3 flex flex-col justify-between";
        card.innerHTML = `
            <div class="space-y-2">
                <div class="flex justify-between items-start gap-2">
                    <span class="text-xs text-slate-400"><i class="fa-solid fa-user text-slate-300 mr-1"></i>${p.pelapor}</span>
                    <div class="flex items-center gap-1.5">
                        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${
                            p.status === 'Selesai' ? 'bg-emerald-50 text-emerald-700' :
                            p.status === 'Proses' ? 'bg-amber-50 text-amber-700' : 'bg-sky-50 text-sky-700'
                        }">${p.status}</span>
                        ${(typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin') ? `
                        <button type="button" onclick="hapusPengaduan(${p.id})" title="Hapus Pengaduan (Khusus Admin)" class="w-6 h-6 inline-flex items-center justify-center rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition">
                            <i class="fa-solid fa-xmark text-xs"></i>
                        </button>` : ''}
                    </div>
                </div>
                <h4 class="font-bold text-slate-800 text-sm">${p.subjek}</h4>
                <p class="text-xs text-slate-600 leading-relaxed">${p.isi}</p>
                ${p.foto ? `<div class="pt-1"><img src="${p.foto}" alt="Foto Pengaduan - ${p.subjek}" class="w-full h-auto rounded-xl border border-slate-200 block"></div>` : ''}
                ${p.tanggapan ? `<p class="text-[11px] text-sky-800 bg-sky-50 border border-sky-100 rounded-lg px-2.5 py-1.5"><strong>Tindak Lanjut:</strong> ${p.tanggapan}</p>` : ''}
                ${canManagePengaduan ? `
                <div class="flex items-center gap-1.5 pt-1">
                    <input id="tanggapan-input-${p.id}" type="text" value="${(p.tanggapan || '').replace(/"/g, '&quot;')}" placeholder="Catatan tindak lanjut pengurus..." class="flex-1 px-2.5 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-sky-500">
                    <button type="button" onclick="simpanTanggapanPengaduan(${p.id})" class="px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[10px] font-semibold">Simpan</button>
                </div>` : ''}
            </div>

            <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span class="text-[10px] text-slate-400">${p.tanggal}</span>
                ${canManagePengaduan ? `
                <div class="space-x-1">
                    <button onclick="updateStatusPengaduan(${p.id}, 'Proses')" class="px-2 py-1 bg-amber-50 text-amber-700 rounded text-[10px] font-semibold">Proses</button>
                    <button onclick="updateStatusPengaduan(${p.id}, 'Selesai')" class="px-2 py-1 bg-emerald-50 text-emerald-700 rounded text-[10px] font-semibold">Selesai</button>
                </div>
                ` : '<span class="text-[10px] text-slate-400 font-medium">Laporan Diterima</span>'}
            </div>
        `;
        container.appendChild(card);
    });
}

// ==================== AUTO-HIDE SIDEBAR + PANAH SAMAR DI TEPI KIRI ====================
let sidebarAutoHideTimer = null;

function getMainContentContainer() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return null;
    return sidebar.nextElementSibling || document.querySelector('main');
}

function getSidebarWidthClass(sidebar) {
    if (!sidebar) return 'md:w-64';
    const wClass = Array.from(sidebar.classList).find(cls => /^w-\d+$|^w-\[[^\]]+\]$/.test(cls));
    return wClass ? `md:${wClass}` : 'md:w-64';
}

function hideSidebarLeft() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    sidebar.classList.add('fixed', 'inset-y-0', 'left-0', 'z-50', '-translate-x-full');
    sidebar.classList.remove('md:translate-x-0', 'md:static', 'md:relative', 'lg:static');

    // Halaman utama melebar penuh sampai tepi kiri
    const mainArea = getMainContentContainer();
    if (mainArea) {
        mainArea.classList.add('w-full', 'max-w-full', 'ml-0', 'md:ml-0', 'lg:ml-0');
        mainArea.classList.remove('md:ml-64', 'lg:ml-64', 'md:pl-64', 'lg:pl-64');
    }

    // Tampilkan tanda panah samar di tepi kiri
    const trigger = document.getElementById('sidebar-hover-trigger');
    if (trigger) {
        trigger.classList.remove('hidden');
        trigger.classList.add('flex');
    }
}

function showSidebarLeft() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    sidebar.classList.add('fixed', 'inset-y-0', 'left-0', 'z-50', getSidebarWidthClass(sidebar));
    sidebar.classList.remove('-translate-x-full');

    // Sesuaikan kembali ruang konten utama saat bilah kiri muncul
    const mainArea = getMainContentContainer();
    if (mainArea) {
        mainArea.classList.add('w-full', 'md:ml-64');
        mainArea.classList.remove('ml-0', 'md:ml-0', 'lg:ml-0');
    }

    // Sembunyikan tanda panah samar saat bilah kiri sedang terbuka
    const trigger = document.getElementById('sidebar-hover-trigger');
    if (trigger) {
        trigger.classList.add('hidden');
        trigger.classList.remove('flex');
    }
}

function resetSidebarAutoHideTimer() {
    clearTimeout(sidebarAutoHideTimer);
    sidebarAutoHideTimer = setTimeout(() => {
        const sidebar = document.getElementById('sidebar');
        if (sidebar && !sidebar.matches(':hover')) {
            hideSidebarLeft();
        }
    }, 5000); // 5 detik
}

function initSidebarAutoHide() {
    const sidebar = document.getElementById('sidebar');
    if (!sidebar) return;

    sidebar.classList.add('transition-transform', 'duration-300', 'ease-in-out');

    const mainArea = getMainContentContainer();
    if (mainArea) {
        mainArea.classList.add('transition-all', 'duration-300', 'ease-in-out', 'w-full');
    }

    // Buat tombol tanda panah samar di tepi kiri tengah layar
    let trigger = document.getElementById('sidebar-hover-trigger');
    if (!trigger) {
        trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.id = 'sidebar-hover-trigger';
        trigger.title = 'Tampilkan menu bilah kiri';
        trigger.className = 'fixed left-0 top-1/2 -translate-y-1/2 z-40 hidden items-center justify-center w-6 h-14 rounded-r-xl bg-slate-800/35 hover:bg-sky-600/90 text-white/75 hover:text-white backdrop-blur-xs shadow-sm border border-l-0 border-white/20 transition-all duration-200 cursor-pointer group';
        trigger.innerHTML = `<i class="fa-solid fa-chevron-right text-xs group-hover:translate-x-0.5 transition-transform"></i>`;

        // Bisa dipicu baik saat kursor diarahkan (hover) maupun saat diklik
        trigger.addEventListener('mouseenter', () => {
            showSidebarLeft();
            clearTimeout(sidebarAutoHideTimer);
        });
        trigger.addEventListener('click', () => {
            showSidebarLeft();
            resetSidebarAutoHideTimer();
        });

        document.body.appendChild(trigger);
    }

    sidebar.addEventListener('mouseenter', () => {
        clearTimeout(sidebarAutoHideTimer);
    });

    sidebar.addEventListener('mouseleave', () => {
        resetSidebarAutoHideTimer();
    });

    const btnOpen = document.getElementById('open-sidebar-btn');
    if (btnOpen) {
        btnOpen.addEventListener('click', () => {
            showSidebarLeft();
            resetSidebarAutoHideTimer();
        });
    }

    showSidebarLeft();
    resetSidebarAutoHideTimer();
}

function closeAllIODropdowns() {
    document.querySelectorAll('[id$="-io-menu"]').forEach(menu => {
        menu.classList.add('hidden');
    });
}

function toggleIODropdown(menuId, event) {
    if (event) event.stopPropagation();
    const targetMenu = document.getElementById(menuId);
    if (!targetMenu) return;
    const isHidden = targetMenu.classList.contains('hidden');
    closeAllIODropdowns();
    if (isHidden) {
        targetMenu.classList.remove('hidden');
    }
}

document.addEventListener('click', function(event) {
    if (!event.target.closest('[data-io-dropdown]')) {
        closeAllIODropdowns();
    }
});


function confirmImportSummary(moduleTitle, detailText) {
    return window.confirm(
        `Konfirmasi Import ${moduleTitle}\n\n${detailText}\n\nLanjutkan menerapkan data ke sistem?`
    );
}

function downloadCSVTemplate(type) {
    closeAllIODropdowns();
    if (type === 'warga') {
        const tpl = "ID,NIK,No KK,Nama,TTL,Gender,Agama,Pekerjaan,No Rumah,Status Tinggal,No HP,Bansos,Gol Darah,Status Hubungan KK\n1,3318010101010001,3318010101010001,Budi Santoso,Pati 10-05-1985,Laki-laki,Islam,Karyawan Swasta,A-01,Tetap,081234567890,Tidak,O,Suami\n";
        downloadCSVFile("Template_Import_Warga_RT02.csv", tpl);
    } else if (type === 'iuran') {
        const tpl = "No,Nama Warga,Jenis Iuran,Jan,Feb,Mar,Apr,Mei,Jun,Jul,Agu,Sep,Okt,Nov,Des\n1,Budi Santoso,10,LUNAS,LUNAS,,,,,,,,,,\n";
        downloadCSVFile("Template_Import_Iuran_RT02.csv", tpl);
    } else if (type === 'arisan') {
        const tpl = "No,Nama Warga,Nominal Bulanan (Rp),Jan,Feb,Mar,Apr,Mei,Jun,Jul,Agu,Sep,Okt,Nov,Des\n1,Budi Santoso,5000,LUNAS,LUNAS,,,,,,,,,,\n";
        downloadCSVFile("Template_Import_Arisan_RT02.csv", tpl);
    } else if (type === 'kegiatan') {
        const tpl = "Jenis,Tanggal,Nama Donatur / Item,Keterangan / PJ,Jumlah (Rp)\nPEMASUKAN,2026-08-01,Warga RT 02,Donasi persiapan acara,500000\nPENGELUARAN,2026-08-05,Toko ATK,Banner & perlengkapan,150000\n";
        downloadCSVFile("Template_Import_Kegiatan_RT02.csv", tpl);
    }
    if (typeof showToast === 'function') {
        showToast(`Template CSV ${type.toUpperCase()} berhasil diunduh.`);
    }
}

function exportSystemBackupJSON() {
    if (typeof currentUser !== 'undefined' && currentUser && !['admin', 'ketua', 'bendahara', 'sekretaris'].includes(currentUser.role)) {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya pengurus yang dapat mengunduh backup sistem.', 'error');
        return;
    }

    const payload = {
        app: 'sistem-rt-02',
        exportedAt: new Date().toISOString(),
        storage: {}
    };

    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        if (key.startsWith('rt_') || key.includes('warga') || key.includes('kas') || key.includes('iuran') || key.includes('arisan') || key.includes('kegiatan')) {
            payload.storage[key] = localStorage.getItem(key);
        }
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `Backup_Sistem_RT02_${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (typeof showToast === 'function') {
        showToast('Backup JSON seluruh data sistem berhasil diunduh.');
    }
}

function triggerRestoreSystemJSON() {
    if (typeof currentUser !== 'undefined' && currentUser && !['admin', 'ketua'].includes(currentUser.role)) {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya Admin atau Ketua RT yang dapat merestore backup penuh.', 'error');
        return;
    }
    const input = document.getElementById('restore-system-json-file');
    if (input) {
        input.value = '';
        input.click();
    }
}

function restoreSystemFromJSON(event) {
    if (typeof currentUser !== 'undefined' && currentUser && !['admin', 'ketua'].includes(currentUser.role)) {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya Admin atau Ketua RT yang dapat merestore backup penuh.', 'error');
        return;
    }
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const parsed = JSON.parse(e.target.result);
            const entries = parsed && parsed.storage && typeof parsed.storage === 'object'
                ? parsed.storage
                : parsed;

            if (!entries || typeof entries !== 'object') {
                throw new Error('Format file backup tidak valid.');
            }

            const keys = Object.keys(entries);
            if (!keys.length) {
                throw new Error('File backup tidak berisi data.');
            }

            if (!window.confirm(`Restore akan menimpa ${keys.length} kunci data sistem di browser ini. Lanjutkan?`)) {
                return;
            }

            keys.forEach(k => {
                const val = typeof entries[k] === 'string' ? entries[k] : JSON.stringify(entries[k]);
                localStorage.setItem(k, val);
            });

            if (typeof showToast === 'function') {
                showToast('Backup sistem berhasil dipulihkan! Memuat ulang aplikasi...');
            }
            setTimeout(() => window.location.reload(), 600);
        } catch (err) {
            if (typeof showToast === 'function') {
                showToast(`Gagal restore backup: ${err.message}`, 'error');
            }
        }
    };
    reader.readAsText(file, 'UTF-8');
}


function parseGiliranDateToTimestamp(tglStr) {
    if (!tglStr) return 0;
    const norm = typeof normalizeGiliranDateFormat === 'function'
        ? normalizeGiliranDateFormat(tglStr)
        : String(tglStr).trim();
    const m = norm.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!m) return 0;
    const day = parseInt(m[1], 10);
    const month = parseInt(m[2], 10) - 1;
    const year = parseInt(m[3], 10);
    return new Date(year, month, day).getTime() || 0;
}

function renderDashboardArisanGiliran() {
    const tbody = document.getElementById('dashboard-arisan-giliran-tbody');
    const badge = document.getElementById('dashboard-arisan-giliran-badge');
    if (!tbody) return;

    const selectedYear = typeof getSelectedArisanYear === 'function' ? getSelectedArisanYear() : '2026';
    const matrix = typeof loadArisanMatrixForYear === 'function'
        ? loadArisanMatrixForYear(selectedYear)
        : (Array.isArray(dataArisanMatrix) ? dataArisanMatrix : []);

    const penerima = matrix
        .filter(item => Boolean(item.dapatGiliran || item.tanggalGiliran))
        .sort((a, b) => {
            const tsA = parseGiliranDateToTimestamp(a.tanggalGiliran);
            const tsB = parseGiliranDateToTimestamp(b.tanggalGiliran);
            if (tsB !== tsA) return tsB - tsA;
            const seqA = Number(a.giliranSeq) || 0;
            const seqB = Number(b.giliranSeq) || 0;
            return seqB - seqA;
        });
    if (badge) {
        badge.innerText = `${penerima.length} Sudah Dapat Giliran (${selectedYear})`;
    }

    tbody.innerHTML = '';
    if (penerima.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center py-5 text-slate-400 text-xs">Belum ada peserta yang ditandai mendapat giliran arisan tahun ${selectedYear}.</td></tr>`;
        return;
    }

    penerima.slice(0, 1).forEach((item, idx) => {
        const warga = typeof dataWarga !== 'undefined' ? dataWarga.find(w => w.id === item.wargaId) : null;
        const namaWarga = warga ? warga.nama : `Warga ID ${item.wargaId}`;
        const tglStr = typeof normalizeGiliranDateFormat === 'function'
            ? (normalizeGiliranDateFormat(item.tanggalGiliran) || '-')
            : (item.tanggalGiliran || '-');

        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100";
        tr.innerHTML = `
            <td class="py-2.5 px-2 text-center text-slate-500 font-medium">${idx + 1}</td>
            <td class="py-2.5 px-3 font-bold text-slate-900">${namaWarga}</td>
            <td class="py-2.5 px-2 text-center">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <i class="fa-solid fa-check text-[10px]"></i> Sudah Dapat
                </span>
            </td>
            <td class="py-2.5 px-3 text-center font-mono font-semibold text-slate-700">${tglStr}</td>
        `;
        tbody.appendChild(tr);
    });
}


function toggleDashboardPreviewPanel(panelName) {
    const panels = {
        iuran: {
            panel: document.getElementById('dash-panel-iuran'),
            btn: document.getElementById('btn-toggle-dash-iuran'),
            icon: document.getElementById('icon-dash-iuran'),
            render: typeof renderDashboardIuranPreview === 'function' ? renderDashboardIuranPreview : null
        },
        arisan: {
            panel: document.getElementById('dash-panel-arisan'),
            btn: document.getElementById('btn-toggle-dash-arisan'),
            icon: document.getElementById('icon-dash-arisan'),
            render: typeof renderDashboardArisanPreview === 'function' ? renderDashboardArisanPreview : null
        }
    };

    const target = panels[panelName];
    if (!target || !target.panel) return;

    const willOpen = target.panel.classList.contains('hidden');

    Object.entries(panels).forEach(([key, cfg]) => {
        if (!cfg.panel) return;
        const shouldShow = key === panelName && willOpen;
        cfg.panel.classList.toggle('hidden', !shouldShow);
        if (cfg.icon) {
            cfg.icon.classList.toggle('fa-chevron-down', !shouldShow);
            cfg.icon.classList.toggle('fa-chevron-up', shouldShow);
        }
        if (cfg.btn) {
            if (shouldShow) {
                cfg.btn.classList.add('ring-2', 'ring-offset-1');
            } else {
                cfg.btn.classList.remove('ring-2', 'ring-offset-1');
            }
        }
    });

    if (willOpen && typeof target.render === 'function') {
        target.render();
    }
}


let isDashSaldoPinnedOpen = false;

function updateDashSaldoUI(isVisible) {
    const panel = document.getElementById('dash-saldo-cards-panel');
    const icon = document.getElementById('icon-dash-saldo');
    const label = document.getElementById('label-dash-saldo');
    const btn = document.getElementById('btn-toggle-dash-saldo');
    if (!panel) return;

    panel.classList.toggle('hidden', !isVisible);
    if (icon) {
        icon.classList.toggle('fa-eye', !isVisible);
        icon.classList.toggle('fa-eye-slash', isVisible);
    }
    if (label) {
        label.textContent = isVisible ? 'Sembunyikan Saldo' : 'Tampilkan Saldo';
    }
    if (btn) {
        btn.classList.toggle('bg-emerald-50/40', isVisible);
    }
}

function showDashSaldoSection(fromHover) {
    if (fromHover && typeof renderJurnal === 'function') {
        renderJurnal();
    }
    updateDashSaldoUI(true);
}

function handleDashSaldoMouseLeave() {
    if (!isDashSaldoPinnedOpen) {
        updateDashSaldoUI(false);
    }
}

function toggleDashSaldoPin() {
    isDashSaldoPinnedOpen = !isDashSaldoPinnedOpen;
    if (isDashSaldoPinnedOpen && typeof renderJurnal === 'function') {
        renderJurnal();
    }
    updateDashSaldoUI(isDashSaldoPinnedOpen);
}

function openLogoPreviewModal(src, altText, captionText) {
    if (!src) return;
    let modal = document.getElementById('logo-preview-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'logo-preview-modal';
        modal.className = 'fixed inset-0 z-[100] bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4';
        modal.onclick = handleLogoBackdropClick;
        modal.innerHTML = `
            <div class="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-100 space-y-4 relative">
                <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h4 id="logo-preview-title" class="text-sm font-bold text-slate-800">Pratinjau Identitas</h4>
                    <button type="button" onclick="closeLogoPreviewModal()" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="flex flex-col items-center gap-3">
                    <img id="logo-preview-img" src="" alt="" class="max-h-64 w-auto object-contain rounded-xl border border-slate-200 bg-slate-50 p-2" />
                    <p id="logo-preview-caption" class="text-xs text-slate-600 font-medium text-center"></p>
                </div>
            </div>
        `;
        document.body.appendChild(modal);
    }
    const imgEl = document.getElementById('logo-preview-img');
    const titleEl = document.getElementById('logo-preview-title');
    const capEl = document.getElementById('logo-preview-caption');
    if (imgEl) {
        imgEl.src = src;
        imgEl.alt = altText || 'Logo';
    }
    if (titleEl) {
        titleEl.textContent = altText || 'Pratinjau Identitas';
    }
    if (capEl) {
        capEl.textContent = captionText || '';
    }
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
}

function handleLogoBackdropClick(event) {
    const modal = document.getElementById('logo-preview-modal');
    if (modal && event && event.target === modal) {
        closeLogoPreviewModal();
    }
}

function closeLogoPreviewModal() {
    const modal = document.getElementById('logo-preview-modal');
    if (modal) {
        modal.classList.add('hidden');
        modal.style.display = 'none';
    }
}

async function syncAndRenderFromSupabase() {
    if (typeof pullFromSupabase !== 'function') return;
    await pullFromSupabase();

    if (typeof applyAppSettings === 'function') applyAppSettings();
    if (typeof renderDashboardStats === 'function') renderDashboardStats();
    if (typeof renderWargaTable === 'function') renderWargaTable();
    if (typeof renderKKList === 'function') renderKKList();
    if (typeof renderJurnal === 'function') renderJurnal();
    if (typeof renderIuranTable === 'function') renderIuranTable();
    if (typeof renderArisanTable === 'function') renderArisanTable();
    if (typeof renderPengaduanList === 'function') renderPengaduanList();
    if (typeof renderDashboardPengaduanProses === 'function') renderDashboardPengaduanProses();
    if (typeof renderInformasiList === 'function') renderInformasiList();
    if (typeof renderDashboardInformasiList === 'function') renderDashboardInformasiList();
    if (typeof renderArsipSuratList === 'function') renderArsipSuratList();
    if (typeof populateAcaraDropdown === 'function') populateAcaraDropdown();
    if (typeof renderUsersTable === 'function') renderUsersTable();
}
