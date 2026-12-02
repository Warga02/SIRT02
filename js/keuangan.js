// ==================== PENYUPLEI TAHUN OTOMATIS ====================
function populateYearDropdowns() {
    const startYear = 2026;
    const currentYear = new Date().getFullYear();
    const maxYear = Math.max(currentYear + 3, 2030);
    const years = [];
    
    for (let y = startYear; y <= maxYear; y++) {
        years.push(y);
    }

    const selectConfigs = [
        { id: 'kas-filter-tahun', hasAll: true, defaultVal: '2026' },
        { id: 'iuran-filter-tahun', hasAll: false, defaultVal: '2026' },
        { id: 'arisan-filter-tahun', hasAll: false, defaultVal: '2026' }
    ];

    selectConfigs.forEach(cfg => {
        const select = document.getElementById(cfg.id);
        if (select) {
            const currentSelected = select.value || cfg.defaultVal;
            select.innerHTML = '';
            
            if (cfg.hasAll) {
                const optAll = document.createElement('option');
                optAll.value = 'semua';
                optAll.innerText = 'Semua Tahun';
                if (currentSelected === 'semua') optAll.selected = true;
                select.appendChild(optAll);
            }

            years.forEach(yr => {
                const opt = document.createElement('option');
                opt.value = yr.toString();
                opt.innerText = `Tahun ${yr}`;
                if (yr.toString() === currentSelected) opt.selected = true;
                select.appendChild(opt);
            });
        }
    });
}

// ==================== JURNAL KAS RT & APPROVAL KETUA RT ====================
function renderJurnal() {
    populateYearDropdowns();
    const tbody = document.getElementById('tabel-jurnal-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    const filterYearEl = document.getElementById('kas-filter-tahun');
    const selectedKasYear = filterYearEl ? filterYearEl.value : 'semua';

    let current17an = 0;
    let currentSosial = 0;
    let totalKaleng = 0;

    const isKetuaOrAdmin = currentUser && ['admin', 'ketua'].includes(currentUser.role);
    const isAdminKas = Boolean(currentUser && currentUser.role === 'admin');

    const filteredJurnal = jurnalKas.filter(item => {
        if (!selectedKasYear || selectedKasYear === 'semua') return true;
        return item.tanggal && item.tanggal.startsWith(selectedKasYear);
    });

    filteredJurnal.forEach((item, index) => {
        const m17 = Number(item.iuran_17an_masuk) || 0;
        const k17 = Number(item.iuran_17an_keluar) || 0;
        const mKaleng = Number(item.kaleng_sosial_masuk) || 0;
        const mSosial = Number(item.kas_sosial_masuk) || 0;
        const kSosial = Number(item.kas_sosial_keluar) || 0;

        const statusApproval = item.status || 'approved';

        if (statusApproval === 'approved') {
            current17an += (m17 - k17);
            currentSosial += (mKaleng + mSosial - kSosial);
            totalKaleng += mKaleng;
        }

        const totalSaldoRow = current17an + currentSosial;

        let badgeHtml = '';
        if (statusApproval === 'pending') {
            badgeHtml = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 flex items-center justify-center gap-1"><i class="fa-solid fa-clock"></i> Menunggu RT</span>`;
        } else if (statusApproval === 'rejected') {
            badgeHtml = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-300 flex items-center justify-center gap-1"><i class="fa-solid fa-xmark"></i> Ditolak</span>`;
        } else {
            badgeHtml = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center justify-center gap-1"><i class="fa-solid fa-check"></i> Disetujui</span>`;
        }

        let actionButtons = '';
        if (statusApproval === 'pending' && isKetuaOrAdmin) {
            actionButtons = `
                <div class="flex items-center justify-center space-x-1">
                    <button onclick="prosesApprovalKas('${item.id}', 'approved')" title="Setujui Pengeluaran" class="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold transition flex items-center gap-1 shadow-xs">
                        <i class="fa-solid fa-check"></i> <span>Setuju</span>
                    </button>
                    <button onclick="prosesApprovalKas('${item.id}', 'rejected')" title="Tolak Pengeluaran" class="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-bold transition flex items-center gap-1 shadow-xs">
                        <i class="fa-solid fa-xmark"></i> <span>Tolak</span>
                    </button>
                </div>
            `;
        } else {
            actionButtons = `
                <div class="flex items-center justify-center space-x-1">
                    <button onclick="openkuitansiModal('${item.id}')" class="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 text-sky-600 hover:bg-sky-100 inline-flex items-center justify-center transition" title="Cetak kuitansi"><i class="fa-solid fa-receipt text-xs"></i></button>
                    ${isAdminKas ? `
                    <button onclick="editTransaksi('${item.id}')" class="w-7 h-7 rounded-lg bg-amber-50 border border-amber-200 text-amber-600 hover:bg-amber-100 inline-flex items-center justify-center transition" title="Edit">
                        <i class="fa-solid fa-pen-to-square text-xs"></i>
                    </button>
                    <button onclick="hapusTransaksi('${item.id}')" class="w-7 h-7 rounded-lg bg-rose-50 border border-rose-200 text-rose-500 hover:bg-rose-100 inline-flex items-center justify-center transition" title="Hapus">
                        <i class="fa-solid fa-trash-can text-xs"></i>
                    </button>` : ''}
                </div>
            `;
        }

        const tr = document.createElement('tr');
        tr.className = statusApproval === 'pending' ? "bg-amber-50/70 border-b border-amber-200 text-xs font-medium" : "hover:bg-slate-50 transition border-b border-slate-100 text-xs";
        
        tr.innerHTML = `
            <td class="py-3 px-3 text-center text-slate-400 font-medium">${index + 1}</td>
            <td class="py-3 px-3 text-slate-600 font-medium whitespace-nowrap">${item.tanggal}</td>
            <td class="py-3 px-3 font-medium text-slate-800">${item.keterangan}</td>
            <td class="py-3 px-3 text-right text-emerald-600 font-medium">${formatRupiah(m17)}</td>
            <td class="py-3 px-3 text-right text-rose-500 font-bold">${formatRupiah(k17)}</td>
            <td class="py-3 px-3 text-right font-extrabold text-slate-900">${formatRupiah(current17an)}</td>
            <td class="py-3 px-3 text-right text-purple-600 font-medium">${formatRupiah(mKaleng)}</td>
            <td class="py-3 px-3 text-right text-emerald-600 font-medium">${formatRupiah(mSosial)}</td>
            <td class="py-3 px-3 text-right text-rose-500 font-bold">${formatRupiah(kSosial)}</td>
            <td class="py-3 px-3 text-right font-extrabold text-slate-900">${formatRupiah(currentSosial)}</td>
            <td class="py-3 px-3 text-right font-extrabold text-blue-600 bg-blue-50/30">${formatRupiah(totalSaldoRow)}</td>
            <td class="py-3 px-3 text-center whitespace-nowrap">${badgeHtml}</td>
            <td class="py-3 px-3 text-center whitespace-nowrap">${actionButtons}</td>
        `;
        tbody.appendChild(tr);
    });

    const elS17 = document.getElementById('stat-saldo-17an');
    const elSSos = document.getElementById('stat-saldo-sosial');
    const elKSos = document.getElementById('stat-kaleng-sosial');
    const elTSal = document.getElementById('stat-total-saldo');

    if (elS17) elS17.innerText = 'Rp ' + current17an.toLocaleString('id-ID');
    if (elSSos) elSSos.innerText = 'Rp ' + currentSosial.toLocaleString('id-ID');
    if (elKSos) elKSos.innerText = 'Rp ' + totalKaleng.toLocaleString('id-ID');
    if (elTSal) elTSal.innerText = 'Rp ' + (current17an + currentSosial).toLocaleString('id-ID');

    const totalSaldoFmt = 'Rp ' + (current17an + currentSosial).toLocaleString('id-ID');
    const saldo17anFmt = 'Rp ' + current17an.toLocaleString('id-ID');
    const saldoSosialFmt = 'Rp ' + currentSosial.toLocaleString('id-ID');

    const statKasDashboard = document.getElementById('stat-kas-saldo');
    if (statKasDashboard) statKasDashboard.innerText = totalSaldoFmt;

    const elDashS17 = document.getElementById('stat-dash-saldo-17an');
    const elDashSSos = document.getElementById('stat-dash-saldo-sosial');
    if (elDashS17) elDashS17.innerText = saldo17anFmt;
    if (elDashSSos) elDashSSos.innerText = saldoSosialFmt;

    const elDashCardKas = document.getElementById('stat-dash-kas-saldo');
    const elDashCard17 = document.getElementById('stat-dash-card-saldo-17an');
    const elDashCardSos = document.getElementById('stat-dash-card-saldo-sosial');
    if (elDashCardKas) elDashCardKas.innerText = totalSaldoFmt;
    if (elDashCard17) elDashCard17.innerText = saldo17anFmt;
    if (elDashCardSos) elDashCardSos.innerText = saldoSosialFmt;

    updateKetuaRTNotificationBadge();
}

function simpanTransaksi(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kas')) return;
    const tanggal = document.getElementById('tx-tanggal').value;
    const keterangan = document.getElementById('tx-keterangan').value;
    const penerimaVal = document.getElementById('tx-penerima') ? document.getElementById('tx-penerima').value.trim() : '';

    let rowData = {
        id: 'TRX-' + Date.now(),
        tanggal: tanggal,
        keterangan: keterangan,
        penerima: penerimaVal || 'Penerima / Vendor',
        iuran_17an_masuk: 0,
        iuran_17an_keluar: 0,
        kaleng_sosial_masuk: 0,
        kas_sosial_masuk: 0,
        kas_sosial_keluar: 0,
        status: 'approved'
    };

    const inputs = document.querySelectorAll('.input-nominal');
    let adaNominal = false;
    let adaPengeluaran = false;

    inputs.forEach(input => {
        const pos = input.getAttribute('data-pos');
        const val = Number(input.value) || 0;
        if (val > 0) {
            rowData[pos] = val;
            adaNominal = true;
            if (pos === 'iuran_17an_keluar' || pos === 'kas_sosial_keluar') {
                adaPengeluaran = true;
            }
        }
    });

    if (!adaNominal) {
        alert("Harap isi minimal satu nominal transaksi!");
        return;
    }

    if (adaPengeluaran && currentUser && !['ketua', 'admin'].includes(currentUser.role)) {
        rowData.status = 'pending';
    }

    jurnalKas.push(rowData);
    saveState();

    document.getElementById('form-mutasi').reset();
    setTanggalOtomatis();
    renderJurnal();
    if (typeof renderLaporanKas === 'function') renderLaporanKas();

    if (rowData.status === 'pending') {
        showToast('Pengeluaran kas diajukan & menunggu persetujuan Ketua RT.', 'info');
    } else {
        showToast('Transaksi kas berhasil diposting!');
    }
}

function ensureEditTransaksiModalExists() {
    if (document.getElementById('modal-edit-transaksi-kas')) return;
    const modalDiv = document.createElement('div');
    modalDiv.id = 'modal-edit-transaksi-kas';
    modalDiv.className = 'fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 hidden';
    modalDiv.innerHTML = `
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-lg p-6 space-y-4 text-xs">
            <div class="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
                    <i class="fa-solid fa-pen-to-square text-amber-600"></i>
                    <span>Edit Transaksi Kas (Khusus Admin)</span>
                </h3>
                <button type="button" onclick="closeEditTransaksiModal()" class="text-slate-400 hover:text-slate-600">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>
            <form id="form-edit-transaksi-kas" onsubmit="simpanEditTransaksi(event)" class="space-y-3">
                <input type="hidden" id="edit-tx-id">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block font-semibold text-slate-600 mb-1">Tanggal</label>
                        <input type="date" id="edit-tx-tanggal" required class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50">
                    </div>
                    <div>
                        <label class="block font-semibold text-slate-600 mb-1">Penerima / Sumber</label>
                        <input type="text" id="edit-tx-penerima" class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50">
                    </div>
                </div>
                <div>
                    <label class="block font-semibold text-slate-600 mb-1">Uraian Keterangan</label>
                    <input type="text" id="edit-tx-keterangan" required class="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block font-semibold text-emerald-700 mb-1">17an Masuk (Rp)</label>
                        <input type="number" min="0" id="edit-tx-17an-masuk" class="w-full px-3 py-2 border border-slate-300 rounded-lg">
                    </div>
                    <div>
                        <label class="block font-semibold text-rose-600 mb-1">17an Keluar (Rp)</label>
                        <input type="number" min="0" id="edit-tx-17an-keluar" class="w-full px-3 py-2 border border-slate-300 rounded-lg">
                    </div>
                    <div>
                        <label class="block font-semibold text-purple-700 mb-1">Kaleng Sosial Masuk (Rp)</label>
                        <input type="number" min="0" id="edit-tx-kaleng-masuk" class="w-full px-3 py-2 border border-slate-300 rounded-lg">
                    </div>
                    <div>
                        <label class="block font-semibold text-emerald-700 mb-1">Kas Sosial Masuk (Rp)</label>
                        <input type="number" min="0" id="edit-tx-sosial-masuk" class="w-full px-3 py-2 border border-slate-300 rounded-lg">
                    </div>
                    <div class="sm:col-span-2">
                        <label class="block font-semibold text-rose-600 mb-1">Kas Sosial Keluar (Rp)</label>
                        <input type="number" min="0" id="edit-tx-sosial-keluar" class="w-full px-3 py-2 border border-slate-300 rounded-lg">
                    </div>
                </div>
                <div class="flex justify-end gap-2 pt-3 border-t border-slate-100">
                    <button type="button" onclick="closeEditTransaksiModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold">Batal</button>
                    <button type="submit" class="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-bold">Simpan Perubahan</button>
                </div>
            </form>
        </div>
    `;
    document.body.appendChild(modalDiv);
}

function editTransaksi(txId) {
    if (!currentUser || currentUser.role !== 'admin') {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya Admin yang dapat mengedit transaksi kas.', 'error');
        else alert('Akses ditolak: Hanya Admin yang dapat mengedit transaksi kas.');
        return;
    }
    const tx = jurnalKas.find(item => String(item.id) === String(txId));
    if (!tx) return;

    ensureEditTransaksiModalExists();
    document.getElementById('edit-tx-id').value = tx.id;
    document.getElementById('edit-tx-tanggal').value = tx.tanggal || '';
    document.getElementById('edit-tx-penerima').value = tx.penerima || '';
    document.getElementById('edit-tx-keterangan').value = tx.keterangan || '';
    document.getElementById('edit-tx-17an-masuk').value = Number(tx.iuran_17an_masuk) || 0;
    document.getElementById('edit-tx-17an-keluar').value = Number(tx.iuran_17an_keluar) || 0;
    document.getElementById('edit-tx-kaleng-masuk').value = Number(tx.kaleng_sosial_masuk) || 0;
    document.getElementById('edit-tx-sosial-masuk').value = Number(tx.kas_sosial_masuk) || 0;
    document.getElementById('edit-tx-sosial-keluar').value = Number(tx.kas_sosial_keluar) || 0;

    const modal = document.getElementById('modal-edit-transaksi-kas');
    if (modal) modal.classList.remove('hidden');
}

function closeEditTransaksiModal() {
    const modal = document.getElementById('modal-edit-transaksi-kas');
    if (modal) modal.classList.add('hidden');
}

function simpanEditTransaksi(e) {
    e.preventDefault();
    if (!currentUser || currentUser.role !== 'admin') {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya Admin yang dapat mengedit transaksi kas.', 'error');
        return;
    }
    const txId = document.getElementById('edit-tx-id').value;
    const idx = jurnalKas.findIndex(item => String(item.id) === String(txId));
    if (idx === -1) return;

    jurnalKas[idx] = {
        ...jurnalKas[idx],
        tanggal: document.getElementById('edit-tx-tanggal').value,
        penerima: document.getElementById('edit-tx-penerima').value.trim() || jurnalKas[idx].penerima || 'Penerima / Vendor',
        keterangan: document.getElementById('edit-tx-keterangan').value.trim(),
        iuran_17an_masuk: Number(document.getElementById('edit-tx-17an-masuk').value) || 0,
        iuran_17an_keluar: Number(document.getElementById('edit-tx-17an-keluar').value) || 0,
        kaleng_sosial_masuk: Number(document.getElementById('edit-tx-kaleng-masuk').value) || 0,
        kas_sosial_masuk: Number(document.getElementById('edit-tx-sosial-masuk').value) || 0,
        kas_sosial_keluar: Number(document.getElementById('edit-tx-sosial-keluar').value) || 0
    };

    saveState();
    closeEditTransaksiModal();
    renderJurnal();
    if (typeof renderLaporanKas === 'function') renderLaporanKas();
    if (typeof showToast === 'function') showToast('Transaksi kas berhasil diperbarui!');
}

async function hapusTransaksi(txIdOrIndex) {
    if (!currentUser || currentUser.role !== 'admin') {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya Admin yang dapat menghapus transaksi kas.', 'error');
        else alert('Akses ditolak: Hanya Admin yang dapat menghapus transaksi kas.');
        return;
    }
    let targetIndex = -1;
    if (typeof txIdOrIndex === 'number') {
        targetIndex = txIdOrIndex;
    } else {
        targetIndex = jurnalKas.findIndex(item => String(item.id) === String(txIdOrIndex));
    }
    if (targetIndex < 0 || targetIndex >= jurnalKas.length) return;

    const targetTx = jurnalKas[targetIndex];
    if (confirm("Apakah Anda yakin ingin menghapus catatan transaksi ini?")) {
        jurnalKas.splice(targetIndex, 1);
        localStorage.setItem('rt_jurnal_kas', JSON.stringify(jurnalKas));
        if (targetTx && targetTx.id !== undefined && targetTx.id !== null && typeof deleteRecordFromSupabase === 'function') {
            await deleteRecordFromSupabase('jurnal_kas', String(targetTx.id));
        }
        if (typeof saveState === 'function') saveState();
        renderJurnal();
        if (typeof renderLaporanKas === 'function') renderLaporanKas();
        if (typeof showToast === 'function') showToast('Catatan transaksi berhasil dihapus.');
    }
}

function prosesApprovalKas(id, statusKeputusan) {
    const tx = jurnalKas.find(t => t.id === id);
    if (!tx) return;

    if (statusKeputusan === 'approved') {
        if (confirm(`Setujui pencatatan pengeluaran kas ini?`)) {
            tx.status = 'approved';
            tx.approvedBy = currentUser ? currentUser.name : 'Ketua RT';
            saveState();
            renderJurnal();
            if (typeof renderLaporanKas === 'function') renderLaporanKas();
            showToast("Pengeluaran kas telah disetujui!");
        }
    } else if (statusKeputusan === 'rejected') {
        if (confirm(`Tolak pengajuan pengeluaran kas ini?`)) {
            tx.status = 'rejected';
            saveState();
            renderJurnal();
            if (typeof renderLaporanKas === 'function') renderLaporanKas();
            showToast("Pengeluaran kas telah ditolak.", "warning");
        }
    }
}

function updateKetuaRTNotificationBadge() {
    if (!currentUser || !['ketua', 'admin'].includes(currentUser.role)) return;

    const pendingCount = jurnalKas.filter(t => t.status === 'pending').length;
    const navKasBtn = document.getElementById('nav-kas');

    if (navKasBtn) {
        let badgeEl = document.getElementById('badge-pending-kas');
        if (!badgeEl) {
            badgeEl = document.createElement('span');
            badgeEl.id = 'badge-pending-kas';
            badgeEl.className = 'ml-auto bg-amber-500 text-slate-900 font-extrabold text-[10px] px-2 py-0.5 rounded-full';
            navKasBtn.appendChild(badgeEl);
        }

        if (pendingCount > 0) {
            badgeEl.innerText = `${pendingCount} Pending`;
            badgeEl.classList.remove('hidden');
        } else {
            badgeEl.classList.add('hidden');
        }
    }
}

// Helper Konversi Angka ke Terbilang Bahasa Indonesia
function terbilangRupiah(angka) {
    const bil = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
    angka = Math.abs(parseInt(angka)) || 0;
    if (angka === 0) return "Nol Rupiah";
    
    function terbilang(n) {
        if (n < 12) return bil[n];
        if (n < 20) return terbilang(n - 10) + " Belas";
        if (n < 100) return terbilang(Math.floor(n / 10)) + " Puluh " + terbilang(n % 10);
        if (n < 200) return "Seratus " + terbilang(n - 100);
        if (n < 1000) return terbilang(Math.floor(n / 100)) + " Ratus " + terbilang(n % 100);
        if (n < 2000) return "Seribu " + terbilang(n - 1000);
        if (n < 1000000) return terbilang(Math.floor(n / 1000)) + " Ribu " + terbilang(n % 1000);
        if (n < 1000000000) return terbilang(Math.floor(n / 1000000)) + " Juta " + terbilang(n % 1000000);
        return terbilang(Math.floor(n / 1000000000)) + " Milyar " + terbilang(n % 1000000000);
    }
    return (terbilang(angka) + " Rupiah").replace(/\s+/g, ' ').trim();
}

function openkuitansiModal(txId) {
    ensurekuitansiModalExists(); // Pastikan modal ter-inject otomatis

    // Ganti pencarian agar aman dengan konversi string (mencegah data tidak ketemu / bernilai null)
    const tx = jurnalKas.find(item => String(item.id) === String(txId));
    if (!tx) {
        alert("Data transaksi tidak ditemukan!");
        return;
    }
    currentActivekuitansiId = tx.id;

    const stampPenerima = document.getElementById('kuitansi-penerima-stamp');
    if (stampPenerima) {
        if (tx.penerimaApproved) {
            stampPenerima.className = "mb-4 inline-block px-3 py-1 border-2 border-emerald-600 text-emerald-700 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-emerald-50/50 cursor-pointer";
            stampPenerima.innerHTML = `<i class="fa-solid fa-square-check mr-1"></i> CONFIRMED & RECEIVED`;
        } else {
            stampPenerima.className = "mb-4 inline-block px-3 py-1 border-2 border-amber-500 text-amber-700 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-amber-50/50 cursor-pointer";
            stampPenerima.innerHTML = `<i class="fa-solid fa-clock mr-1"></i> KLIK UNTUK APPROVE`;
        }
    }

    const modal = document.getElementById('modal-kuitansi');
    if (!modal) return;

    // Perhitungan nominal masuk dan keluar secara akurat
    const totalKeluar = Number(tx.iuran_17an_keluar || 0) + Number(tx.kas_sosial_keluar || 0);
    const totalMasuk = Number(tx.iuran_17an_masuk || 0) + Number(tx.kaleng_sosial_masuk || 0) + Number(tx.kas_sosial_masuk || 0);
    
    let nominal = totalKeluar > 0 ? totalKeluar : totalMasuk;

    let posInfo = [];
    if (tx.iuran_17an_keluar) posInfo.push("Iuran 17an (Keluar)");
    if (tx.kas_sosial_keluar) posInfo.push("Kas Sosial (Keluar)");
    if (tx.iuran_17an_masuk) posInfo.push("Iuran 17an (Masuk)");
    if (tx.kaleng_sosial_masuk) posInfo.push("Kaleng Sosial (Masuk)");
    if (tx.kas_sosial_masuk) posInfo.push("Kas Sosial (Masuk)");

    document.getElementById('kuitansi-no').innerText = `KW-${tx.id}`;
    document.getElementById('kuitansi-penerima').innerText = `: ${tx.penerima || 'Penerima / Vendor'}`;
    document.getElementById('kuitansi-nominal').innerText = `: Rp ${nominal.toLocaleString('id-ID')}`;
    document.getElementById('kuitansi-terbilang').innerText = `: ${terbilangRupiah(nominal)}`;
    document.getElementById('kuitansi-uraian').innerText = `: ${tx.keterangan}`;
    document.getElementById('kuitansi-pos').innerText = `: ${posInfo.join(', ') || 'Kas Umum'}`;
    document.getElementById('kuitansi-ttd-penerima').innerText = `( ${tx.penerima || '....................'} )`;

    let namaBendahara = tx.createdBy || (currentUser && currentUser.role === 'bendahara' ? currentUser.name : null);
    if (!namaBendahara) {
        const uBendahara = (typeof usersData !== 'undefined' ? usersData : initialUsers).find(u => u.role === 'bendahara');
        namaBendahara = uBendahara ? uBendahara.name : 'Ibu Ratna Pertiwi';
    }
    const elTtdBendahara = document.getElementById('kuitansi-ttd-bendahara');
    if (elTtdBendahara) elTtdBendahara.innerText = `( ${namaBendahara} )`;

    const stampBendahara = document.getElementById('kuitansi-bendahara-stamp');
    if (stampBendahara) {
        stampBendahara.className = "mb-4 inline-block px-3 py-1 border-2 border-blue-600 text-blue-700 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-blue-50/50";
        stampBendahara.innerHTML = `<i class="fa-solid fa-pen-nib mr-1"></i> CREATED BY BENDAHARA`;
    }

    let namaKetua = tx.approvedBy;
    if (!namaKetua) {
        const uKetua = (typeof usersData !== 'undefined' ? usersData : initialUsers).find(u => u.role === 'ketua');
        namaKetua = uKetua ? uKetua.name : 'Pak Budi Santoso';
    }
    const elTtdKetua = document.getElementById('kuitansi-ttd-ketua');
    if (elTtdKetua) elTtdKetua.innerText = `( ${namaKetua} )`;

    const stampContainer = document.getElementById('kuitansi-approval-stamp');
    if (stampContainer) {
        if (tx.status === 'approved') {
            stampContainer.className = "mb-4 inline-block px-3 py-1 border-2 border-emerald-600 text-emerald-600 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-emerald-50/50";
            stampContainer.innerHTML = `<i class="fa-solid fa-stamp mr-1"></i> APPROVED BY KETUA RT`;
        } else if (tx.status === 'rejected') {
            stampContainer.className = "mb-4 inline-block px-3 py-1 border-2 border-rose-600 text-rose-600 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-rose-50/50";
            stampContainer.innerHTML = `<i class="fa-solid fa-xmark mr-1"></i> REJECTED BY KETUA RT`;
        } else {
            stampContainer.className = "mb-4 inline-block px-3 py-1 border-2 border-amber-500 text-amber-600 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-amber-50/50";
            stampContainer.innerHTML = `<i class="fa-solid fa-clock mr-1"></i> MENUNGGU APPROVAL KETUA RT`;
        }
    }

    modal.classList.remove('hidden');
}

function closekuitansiModal() {
    const modal = document.getElementById('modal-kuitansi');
    if (modal) modal.classList.add('hidden');
}

let currentActivekuitansiId = null;

function togglePenerimaApprove() {
    if (!currentActivekuitansiId) return;
    const tx = jurnalKas.find(item => item.id === currentActivekuitansiId);
    if (!tx) return;

    tx.penerimaApproved = !tx.penerimaApproved;
    saveState();
    openkuitansiModal(currentActivekuitansiId);
    renderJurnal();
    showToast(tx.penerimaApproved ? 'Penerima telah mengkonfirmasi/approve kuitansi!' : 'Status konfirmasi penerima dibatalkan.', tx.penerimaApproved ? 'success' : 'info');
}

// ==================== INJEKSI DINAMIS MODAL kuitansi RT ====================
function ensurekuitansiModalExists() {
    if (document.getElementById('modal-kuitansi')) return;

    const modalDiv = document.createElement('div');
    modalDiv.id = 'modal-kuitansi';
    modalDiv.className = 'fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 hidden overflow-y-auto';
    modalDiv.innerHTML = `
        <div class="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden my-8">
            <div class="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 no-print">
                <h3 class="font-bold text-slate-800 text-sm flex items-center gap-2">
                    <i class="fa-solid fa-receipt text-sky-600"></i>
                    <span>Tanda Bukti Pengeluaran Uang (kuitansi RT)</span>
                </h3>
                <div class="relative inline-block text-left">
            <button type="button" onclick="toggleShareDropdownPengeluaran()" class="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow flex items-center space-x-2 transition">
                <i class="fa-solid fa-share-nodes"></i>
                <span>Kirim Gambar</span>
                <i class="fa-solid fa-chevron-down text-xs"></i>
            </button>
            <div id="share-dropdown-pengeluaran" class="hidden absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-xl border border-slate-100 py-2 z-50">
                <button onclick="sharePengeluaranWhatsApp()" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center space-x-3 transition">
                    <i class="fa-brands fa-whatsapp text-emerald-600 text-lg"></i>
                    <span class="font-medium">Kirim ke WhatsApp</span>
                </button>
                <button onclick="sharePengeluaranTelegram()" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-sky-50 hover:text-sky-700 flex items-center space-x-3 transition">
                    <i class="fa-brands fa-telegram text-sky-500 text-lg"></i>
                    <span class="font-medium">Kirim ke Telegram</span>
                </button>
                <button onclick="downloadPengeluaranImage()" class="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center space-x-3 transition border-t border-slate-100">
                    <i class="fa-solid fa-download text-slate-500"></i>
                    <span>Unduh Gambar (.png)</span>
                </button>
            </div>
        </div>
                <div class="flex items-center space-x-2">
                    <button onclick="window.print()" class="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition flex items-center space-x-1.5">
                        <i class="fa-solid fa-print"></i>
                        <span>Cetak kuitansi</span>
                    </button>
                    <button onclick="closekuitansiModal()" class="text-slate-400 hover:text-slate-600 p-1">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>
            </div>
            
            <div id="kuitansi-printable-area" class="p-8 bg-white text-slate-900 font-sans leading-relaxed text-xs">
                <!-- Header kuitansi -->
                <div class="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-4">
                    <div>
                        <h2 class="font-black text-slate-900 text-base uppercase tracking-wider">RUKUN TETANGGA 02 / RW 02</h2>
                        <p class="text-[11px] text-slate-600">Kelurahan Jati Kulon, Kecamatan Jati, Kota Kudus</p>
                    </div>
                    <div class="text-right">
                        <span class="px-3 py-1 bg-slate-100 text-slate-800 font-mono font-bold text-xs rounded-md border border-slate-300">KUITANSI PENGELUARAN</span>
                        <p class="text-[10px] text-slate-500 mt-1 font-mono">No: <span id="kuitansi-no" class="font-bold text-slate-800">KW-2026-10-001</span></p>
                    </div>
                </div>

                <!-- Isi kuitansi -->
                <table class="w-full text-xs mb-6 space-y-2">
                    <tr class="align-top">
                        <td class="w-32 py-1.5 text-slate-500 font-semibold">Telah Dibayarkan Ke</td>
                        <td class="py-1.5 font-bold text-slate-800" id="kuitansi-penerima">: Vendor / Toko / PJ Kegiatan</td>
                    </tr>
                    <tr class="align-top">
                        <td class="py-1.5 text-slate-500 font-semibold">Jumlah Uang</td>
                        <td class="py-1.5 font-bold text-emerald-700 text-sm font-mono" id="kuitansi-nominal">: Rp 0</td>
                    </tr>
                    <tr class="align-top">
                        <td class="py-1.5 text-slate-500 font-semibold">Terbilang</td>
                        <td class="py-1.5 font-semibold text-slate-700 italic bg-slate-50 p-2 rounded border border-slate-100" id="kuitansi-terbilang">: Zero Rupiah</td>
                    </tr>
                    <tr class="align-top">
                        <td class="py-1.5 text-slate-500 font-semibold">Untuk Keperluan</td>
                        <td class="py-1.5 font-medium text-slate-800" id="kuitansi-uraian">: Uraian Transaksi Kas</td>
                    </tr>
                    <tr class="align-top">
                        <td class="py-1.5 text-slate-500 font-semibold">Pos Kas Terpotong</td>
                        <td class="py-1.5 font-bold text-sky-700" id="kuitansi-pos">: Pos Iuran 17an / Kas Sosial</td>
                    </tr>
                </table>

                <!-- Tanda Tangan & Persetujuan -->
                <div class="grid grid-cols-3 gap-4 text-center text-[11px] pt-6 border-t border-slate-200 mt-6">
                    <div>
                        <p class="text-slate-500 mb-2">Penerima Uang,</p>
                        <div id="kuitansi-penerima-stamp" class="mb-4 inline-block px-3 py-1 border-2 border-amber-500 text-amber-700 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-amber-50/50 cursor-pointer" onclick="togglePenerimaApprove()" title="Klik untuk ubah status konfirmasi penerima">
                            <i class="fa-solid fa-clock mr-1"></i> KLIK UNTUK APPROVE
                        </div>
                        <p class="font-bold underline text-slate-800" id="kuitansi-ttd-penerima">( .................... )</p>
                    </div>
                    <div>
                        <p class="text-slate-500 mb-2">Bendahara RT,</p>
                        <div id="kuitansi-bendahara-stamp" class="mb-4 inline-block px-3 py-1 border-2 border-blue-600 text-blue-700 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-blue-50/50">
                            <i class="fa-solid fa-pen-nib mr-1"></i> CREATED BY BENDAHARA
                        </div>
                        <p class="font-bold underline text-slate-800" id="kuitansi-ttd-bendahara">( Bendahara RT 02 )</p>
                    </div>
                    <div>
                        <p class="text-slate-500 mb-2">Disetujui Oleh,</p>
                        <div id="kuitansi-approval-stamp" class="mb-4 inline-block px-3 py-1 border-2 border-emerald-600 text-emerald-600 font-bold uppercase rounded text-[10px] transform -rotate-3 bg-emerald-50/50">
                            <i class="fa-solid fa-stamp mr-1"></i> APPROVED BY KETUA RT
                        </div>
                        <p class="font-bold underline text-slate-800" id="kuitansi-ttd-ketua">( Pak Budi Santoso )</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modalDiv);
}

// Toggle Dropdown Kirim Gambar Kuitansi Pengeluaran
function toggleShareDropdownPengeluaran() {
    const menu = document.getElementById('share-dropdown-pengeluaran');
    if (menu) {
        menu.classList.toggle('hidden');
    }
}

// Tutup dropdown jika mengklik di luar area
window.addEventListener('click', function(e) {
    if (!e.target.closest('button[onclick="toggleShareDropdownPengeluaran()"]') && !e.target.closest('#share-dropdown-pengeluaran')) {
        const menu = document.getElementById('share-dropdown-pengeluaran');
        if (menu && !menu.classList.contains('hidden')) {
            menu.classList.add('hidden');
        }
    }
});

/**
 * Memastikan library html2canvas tersedia sebelum merender gambar
 */
function ensureHtml2CanvasLoaded() {
    return new Promise((resolve, reject) => {
        if (typeof html2canvas !== 'undefined') {
            resolve();
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Gagal memuat library html2canvas. Pastikan koneksi internet aktif.'));
        document.head.appendChild(script);
    });
}

/**
 * Helper mendapatkan nomor kuitansi aktif untuk nama file
 */
function getKuitansiFilename() {
    const noEl = document.getElementById('kuitansi-no');
    const noKuitansi = noEl ? noEl.innerText.trim().replace(/[/\\?%*:|"<>\s]/g, '_') : 'KW_Pengeluaran';
    return `Kuitansi_${noKuitansi}.png`;
}

/**
 * Render area kuitansi pengeluaran menjadi Image Blob
 */
async function generatePengeluaranImageBlob() {
    // Target langsung ke #kuitansi-printable-area sesuai struktur di ensurekuitansiModalExists()
    const printArea = document.getElementById('kuitansi-printable-area') ||
                      document.querySelector('#modal-kuitansi #kuitansi-printable-area') ||
                      document.querySelector('#kuitansi-pengeluaran-print-area');
    
    if (!printArea) {
        alert('Area kuitansi (#kuitansi-printable-area) tidak ditemukan.');
        return null;
    }

    // Pastikan modal dalam keadaan terlihat saat di-capture
    const modal = document.getElementById('modal-kuitansi');
    if (modal && modal.classList.contains('hidden')) {
        alert('Silakan buka tampilan kuitansi terlebih dahulu.');
        return null;
    }

    try {
        await ensureHtml2CanvasLoaded();

        // Tunggu sebentar agar font/icon siap dirender sempurna
        if (document.fonts && document.fonts.ready) {
            await document.fonts.ready;
        }

        const canvas = await html2canvas(printArea, {
            scale: 2,
            useCORS: true,
            allowTaint: false,
            logging: false,
            backgroundColor: '#ffffff',
            windowWidth: printArea.scrollWidth,
            windowHeight: printArea.scrollHeight
        });
        
        return new Promise((resolve) => {
            canvas.toBlob((blob) => {
                resolve(blob);
            }, 'image/png', 1.0);
        });
    } catch (err) {
        console.error('Detail Error html2canvas:', err);
        alert('Gagal merender gambar kuitansi: ' + (err.message || err));
        return null;
    }
}

/**
 * Unduh gambar kuitansi pengeluaran (.png)
 */
async function downloadPengeluaranImage() {
    const blob = await generatePengeluaranImageBlob();
    if (!blob) return;

    const fileName = getKuitansiFilename();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    const menu = document.getElementById('share-dropdown-pengeluaran');
    if (menu) {
        menu.classList.add('hidden');
    }
}

/**
 * Kirim gambar kuitansi pengeluaran ke WhatsApp
 */
async function sharePengeluaranWhatsApp() {
    const noKuitansi = document.getElementById('kuitansi-no')?.innerText || '-';
    const penerima = document.getElementById('kuitansi-penerima')?.innerText.replace(/^:\s*/, '') || 'Penerima';
    const nominal = document.getElementById('kuitansi-nominal')?.innerText.replace(/^:\s*/, '') || 'Rp 0';
    const uraian = document.getElementById('kuitansi-uraian')?.innerText.replace(/^:\s*/, '') || '-';

    const message = `*TANDA BUKTI PENGELUARAN KAS RT 02 / RW 02*\n` +
                    `No. Kuitansi : ${noKuitansi}\n` +
                    `Penerima     : ${penerima}\n` +
                    `Nominal      : ${nominal}\n` +
                    `Keperluan    : ${uraian}\n\n` +
                    `Silakan periksa lampiran gambar kuitansi resmi.`;

    const blob = await generatePengeluaranImageBlob();
    if (!blob) return;

    const fileName = getKuitansiFilename();
    const file = new File([blob], fileName, { type: 'image/png' });

    // 1. Jika perangkat mendukung Web Share API dengan file (Android / iOS / Safari / Edge)
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
            await navigator.share({
                title: 'Kuitansi Pengeluaran RT 02',
                text: message,
                files: [file]
            });
            toggleShareDropdownPengeluaran();
            return;
        } catch (err) {
            if (err.name === 'AbortError') return; // User membatalkan share sheet
            console.log('Web Share beralih ke mode Desktop:', err);
        }
    }

    // 2. Mode Desktop (WhatsApp Web / Desktop): Salin gambar ke Clipboard + Unduh otomatis
    let copiedToClipboard = false;
    if (navigator.clipboard && window.ClipboardItem) {
        try {
            await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob })
            ]);
            copiedToClipboard = true;
        } catch (clipErr) {
            console.warn('Gagal menyalin otomatis ke clipboard:', clipErr);
        }
    }

    // Tetap unduh gambar sebagai cadangan lampiran
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    if (typeof showToast === 'function') {
        showToast(
            copiedToClipboard
                ? 'Gambar kuitansi disalin ke clipboard & diunduh! Tekan Ctrl+V di chat WhatsApp.'
                : 'Gambar kuitansi berhasil diunduh! Silakan lampirkan di WhatsApp.',
            'success'
        );
    }

    const catatan = copiedToClipboard
        ? `_(Gambar kuitansi telah disalin ke clipboard & diunduh — tekan Ctrl+V di kolom chat untuk menempelkan gambar)_`
        : `_(File gambar ${fileName} telah diunduh — silakan lampirkan gambar tersebut di chat ini)_`;

    const encodedMessage = encodeURIComponent(`${message}\n\n${catatan}`);
    window.open(`https://api.whatsapp.com/send?text=${encodedMessage}`, '_blank');
    toggleShareDropdownPengeluaran();
}

/**
 * Kirim gambar kuitansi pengeluaran ke Telegram
 */
async function sharePengeluaranTelegram() {
    const noKuitansi = document.getElementById('kuitansi-no')?.innerText || '-';
    const message = `Kuitansi Pengeluaran RT 02 / RW 02 Jati Kulon (${noKuitansi}).`;
    const blob = await generatePengeluaranImageBlob();
    if (!blob) return;

    const fileName = getKuitansiFilename();

    // Salin gambar ke clipboard jika didukung browser desktop
    if (navigator.clipboard && window.ClipboardItem) {
        try {
            await navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob })
            ]);
        } catch (e) {}
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    const encodedMessage = encodeURIComponent(message + `\n\n(File gambar ${fileName} telah diunduh/disalin untuk dilampirkan).`);
    window.open(`https://t.me/share/url?url=&text=${encodedMessage}`, '_blank');
    toggleShareDropdownPengeluaran();
}