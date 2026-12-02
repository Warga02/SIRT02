// ==================== MODUL LAPORAN KEGIATAN & DONASI ACARA ====================
// Dipindahkan dari js/main.js agar terpisah secara modular (sistem-rt-02)

const initialKegiatanData = {};

const initialAcaraList = [
    { key: '17an', label: 'Peringatan HUT RI ke-79 (17 Agustusan)' },
    { key: 'halalbihalal', label: 'Halal Bihalal & Silaturahmi Warga' },
    { key: 'kerjabakti', label: 'Kerja Bakti & Penghijauan RT' }
];

// --- STORAGE HELPERS ---
function getStoredKegiatanData() {
    const data = localStorage.getItem('rt_kegiatan_data');
    return data ? JSON.parse(data) : initialKegiatanData;
}

function saveStoredKegiatanData(data) {
    localStorage.setItem('rt_kegiatan_data', JSON.stringify(data));
    if (typeof pushToSupabase === 'function') pushToSupabase();
}

function getStoredAcaraList() {
    const list = localStorage.getItem('rt_acara_list');
    return list ? JSON.parse(list) : initialAcaraList;
}

// --- DROPDOWN & MODAL ACARA ---
function populateAcaraDropdown() {
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;

    const acaraList = getStoredAcaraList();
    const currentVal = selectElem.value;

    selectElem.innerHTML = '';
    acaraList.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.key;
        opt.textContent = item.label;
        selectElem.appendChild(opt);
    });

    if (currentVal && acaraList.some(a => a.key === currentVal)) {
        selectElem.value = currentVal;
    } else if (acaraList.length > 0) {
        selectElem.value = acaraList[0].key;
    }

    renderKegiatanData();
}

function openAcaraModal() {
    const m = document.getElementById('modalAcaraBaru');
    if (m) m.classList.remove('hidden');
}

function closeAcaraModal() {
    const m = document.getElementById('modalAcaraBaru');
    if (m) m.classList.add('hidden');
    const f = document.getElementById('formAcaraBaru');
    if (f) f.reset();
}

function getPanitiaAcaraByKey(keyAcara) {
    const list = getStoredAcaraList();
    const found = Array.isArray(list) ? list.find(a => a.key === keyAcara) : null;
    if (found && found.panitia && String(found.panitia).trim()) {
        return String(found.panitia).trim();
    }
    const panitiaMap = JSON.parse(localStorage.getItem('rt_acara_panitia')) || {};
    if (panitiaMap[keyAcara] && String(panitiaMap[keyAcara]).trim()) {
        return String(panitiaMap[keyAcara]).trim();
    }
    return 'Panitia Kegiatan';
}

function saveAcaraBaru(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    const namaAcara = document.getElementById('formNamaAcara').value.trim();
    const namaPanitiaInput = document.getElementById('formNamaPanitia');
    const namaPanitia = namaPanitiaInput ? namaPanitiaInput.value.trim() : '';
    if (!namaAcara) return;

    const key = 'acara_' + Date.now();
    const list = getStoredAcaraList();

    list.push({ key: key, label: namaAcara, panitia: namaPanitia || 'Panitia Kegiatan' });
    localStorage.setItem('rt_acara_list', JSON.stringify(list));

    const panitiaMap = JSON.parse(localStorage.getItem('rt_acara_panitia')) || {};
    panitiaMap[key] = namaPanitia || 'Panitia Kegiatan';
    localStorage.setItem('rt_acara_panitia', JSON.stringify(panitiaMap));

    const dataAll = getStoredKegiatanData();
    if (!dataAll[key]) {
        dataAll[key] = [];
        saveStoredKegiatanData(dataAll);
    }

    populateAcaraDropdown();
    const selectElem = document.getElementById('kegiatanSelect');
    if (selectElem) selectElem.value = key;
    renderKegiatanData();
    closeAcaraModal();

    if (typeof showToast === 'function') {
        showToast(`Acara "${namaAcara}" berhasil ditambahkan!`);
    }
}

function updateHapusAcaraVisibility() {
    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin';
    const btnHapus = document.getElementById('btn-hapus-acara') || document.querySelector('button[onclick*="hapusAcaraKegiatan"]');
    const sepHapus = document.getElementById('separator-hapus-acara');
    if (btnHapus) {
        btnHapus.classList.toggle('hidden', !isAdmin);
    }
    if (sepHapus) {
        sepHapus.classList.toggle('hidden', !isAdmin);
    }
}

async function hapusAcaraKegiatan() {
    const isAdmin = typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin';
    if (!isAdmin) {
        if (typeof showToast === 'function') showToast('Akses ditolak: Hanya user Admin yang dapat menghapus acara kegiatan.', 'error');
        else alert('Akses ditolak: Hanya user Admin yang dapat menghapus acara kegiatan.');
        return;
    }
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem || !selectElem.value) {
        if (typeof showToast === 'function') showToast('Pilih acara kegiatan yang ingin dihapus terlebih dahulu!', 'error');
        else alert('Pilih acara kegiatan yang ingin dihapus terlebih dahulu!');
        return;
    }

    const selectedIndex = selectElem.selectedIndex;
    const namaAcara = selectElem.options[selectedIndex].text;
    const keyAcara = selectElem.value;

    if (confirm(`Apakah Anda yakin ingin menghapus acara kegiatan "${namaAcara}"?`)) {
        let list = getStoredAcaraList();
        list = list.filter(item => item.key !== keyAcara && item.label !== namaAcara);
        localStorage.setItem('rt_acara_list', JSON.stringify(list));

        const dataAll = getStoredKegiatanData();
        if (dataAll[keyAcara]) {
            delete dataAll[keyAcara];
            localStorage.setItem('rt_kegiatan_data', JSON.stringify(dataAll));
        }

        if (typeof initSupabaseClient === 'function') {
            const client = initSupabaseClient();
            if (client) {
                try {
                    await client.from('kegiatan_laporan').delete().eq('periode_key', keyAcara);
                } catch (err) {
                    console.warn('Gagal menghapus data acara di Supabase:', err);
                }
            }
        }
        if (typeof pushToSupabase === 'function') pushToSupabase();

        populateAcaraDropdown();
        renderKegiatanData();

        if (typeof showToast === 'function') showToast(`Acara "${namaAcara}" berhasil dihapus!`);
        else alert(`Acara "${namaAcara}" berhasil dihapus!`);
    }
}

// --- RENDER TABEL & STATISTIK KEGIATAN ---
function renderKegiatanData() {
    updatePendingKegiatanBadge();
    updateHapusAcaraVisibility();
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;
    const me = selectElem.value;
    const tahunElem = document.getElementById('tahunSelect');
    const tahunTerpilih = tahunElem ? tahunElem.value : 'semua';

    const dataAll = getStoredKegiatanData();
    let list = dataAll[me] || [];

    if (tahunTerpilih !== 'semua') {
        list = list.filter(item => {
            if (!item.tgl) return false;
            return item.tgl.startsWith(tahunTerpilih);
        });
    }

    let totalIn = 0;
    let totalOut = 0;

    const tbodyIn = document.getElementById('tableKegiatanPemasukan');
    const tbodyOut = document.getElementById('tableKegiatanPengeluaran');

    if (!tbodyIn || !tbodyOut) return;

    tbodyIn.innerHTML = '';
    tbodyOut.innerHTML = '';

    const canEditKegiatan = typeof canWritePage === 'function' ? canWritePage('kegiatan') : true;

    list.forEach((item) => {
        const realIndex = dataAll[me] ? dataAll[me].indexOf(item) : 0;

        if (item.jenis === 'pemasukan') {
            totalIn += item.jumlah;
            tbodyIn.innerHTML += `
                <tr class="hover:bg-slate-50 transition border-b border-slate-100">
                    <td class="p-3">${item.tgl}</td>
                    <td class="p-3 font-semibold text-slate-800">${item.nama}</td>
                    <td class="p-3 text-slate-500">${item.ket}</td>
                    <td class="p-3 text-right font-bold text-emerald-600">Rp ${Number(item.jumlah).toLocaleString('id-ID')}</td>
                    <td class="p-3 text-center space-x-1">
                        <button onclick="cetakkuitansiKegiatan(${realIndex})" title="Cetak kuitansi" class="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg"><i class="fa-solid fa-receipt"></i></button>
                        ${canEditKegiatan ? `
                        <button onclick="editKegiatanItem(${realIndex})" title="Edit" class="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button onclick="deleteKegiatanItem(${realIndex})" title="Hapus" class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><i class="fa-solid fa-trash"></i></button>
                        ` : ''}
                    </td>
                </tr>
            `;
        } else {
            const statusApproval = item.status || 'approved';
            if (statusApproval === 'approved') {
                totalOut += item.jumlah;
            }

            const isKetuaOrAdmin = typeof currentUser !== 'undefined' && currentUser && ['admin', 'ketua'].includes(currentUser.role);
            let statusCellContent = '';

            if (isKetuaOrAdmin && statusApproval === 'pending') {
                statusCellContent = `
                    <div class="flex items-center justify-center gap-1.5 whitespace-nowrap">
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 mr-1">Menunggu RT</span>
                        <button onclick="prosesApprovalKegiatanItem('${me}', ${realIndex}, 'approved')" class="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg shadow-sm transition">
                            <i class="fa-solid fa-check"></i> Setuju
                        </button>
                        <button onclick="prosesApprovalKegiatanItem('${me}', ${realIndex}, 'rejected')" class="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold rounded-lg shadow-sm transition">
                            <i class="fa-solid fa-xmark"></i> Tolak
                        </button>
                    </div>
                `;
            } else {
                if (statusApproval === 'pending') {
                    statusCellContent = '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">Menunggu Persetujuan RT</span>';
                } else if (statusApproval === 'approved') {
                    statusCellContent = '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300"><i class="fa-solid fa-check mr-1"></i> Disetujui</span>';
                } else {
                    statusCellContent = '<span class="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300"><i class="fa-solid fa-xmark mr-1"></i> Ditolak</span>';
                }
            }

            const actionButtons = `
                <button onclick="cetakkuitansiKegiatan(${realIndex})" title="Cetak kuitansi" class="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg"><i class="fa-solid fa-receipt"></i></button>
                ${canEditKegiatan ? `
                <button onclick="editKegiatanItem(${realIndex})" title="Edit" class="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="deleteKegiatanItem(${realIndex})" title="Hapus" class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><i class="fa-solid fa-trash"></i></button>
                ` : ''}
            `;

            tbodyOut.innerHTML += `
                <tr class="hover:bg-slate-50 transition border-b border-slate-100 ${statusApproval === 'pending' ? 'bg-amber-50/70' : ''}">
                    <td class="p-3">${item.tgl}</td>
                    <td class="p-3 font-semibold text-slate-800">${item.nama}</td>
                    <td class="p-3 text-slate-500">${item.ket}</td>
                    <td class="p-3 text-right font-bold text-rose-600">Rp ${Number(item.jumlah).toLocaleString('id-ID')}</td>
                    <td class="p-3 text-center">${statusCellContent}</td>
                    <td class="p-3 text-center whitespace-nowrap">${actionButtons}</td>
                </tr>
            `;
        }
    });

    document.getElementById('statKegiatanPemasukan').innerText = 'Rp ' + Number(totalIn).toLocaleString('id-ID');
    document.getElementById('statKegiatanPengeluaran').innerText = 'Rp ' + Number(totalOut).toLocaleString('id-ID');
    document.getElementById('statKegiatanSaldo').innerText = 'Rp ' + Number(totalIn - totalOut).toLocaleString('id-ID');
}

// --- MODAL & CRUD TRANSAKSI KEGIATAN ---
function openKegiatanModal() {
    const m = document.getElementById('modalKegiatan');
    if (m) m.classList.remove('hidden');
}

function closeKegiatanModal() {
    const m = document.getElementById('modalKegiatan');
    if (m) m.classList.add('hidden');
}

function saveKegiatanTransaksi(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;
    const me = selectElem.value;
    const dataAll = getStoredKegiatanData();
    if (!dataAll[me]) dataAll[me] = [];

    const jenisVal = document.getElementById('formKegiatanJenis').value;
    const isKetuaOrAdmin = typeof currentUser !== 'undefined' && currentUser && ['admin', 'ketua'].includes(currentUser.role);
    const statusDefault = (jenisVal === 'pengeluaran' && !isKetuaOrAdmin) ? 'pending' : 'approved';

    const newItem = {
        id: 'KEG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        tgl: document.getElementById('formKegiatanTanggal').value,
        jenis: jenisVal,
        nama: document.getElementById('formKegiatanNama').value,
        ket: document.getElementById('formKegiatanKet').value,
        jumlah: Number(document.getElementById('formKegiatanNominal').value),
        status: statusDefault,
        approvedBy: statusDefault === 'approved' ? (typeof currentUser !== 'undefined' && currentUser ? currentUser.name : 'Ketua RT') : null,
        penerimaApproved: false
    };

    dataAll[me].push(newItem);
    saveStoredKegiatanData(dataAll);
    closeKegiatanModal();
    renderKegiatanData();
    
    const formApp = document.getElementById('formKegiatanApp');
    if (formApp) formApp.reset();

    if (statusDefault === 'pending') {
        if (typeof showToast === 'function') showToast('Pengeluaran dana kegiatan diajukan & menunggu persetujuan Ketua RT.', 'info');
    } else {
        if (typeof showToast === 'function') showToast('Transaksi kegiatan berhasil disimpan!');
    }
}

function editKegiatanItem(index) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;
    const me = selectElem.value;
    const dataAll = getStoredKegiatanData();
    if (dataAll[me] && dataAll[me][index]) {
        const item = dataAll[me][index];
        document.getElementById('formKegiatanJenis').value = item.jenis;
        document.getElementById('formKegiatanTanggal').value = item.tgl;
        document.getElementById('formKegiatanNama').value = item.nama;
        document.getElementById('formKegiatanKet').value = item.ket;
        document.getElementById('formKegiatanNominal').value = item.jumlah;

        dataAll[me].splice(index, 1);
        saveStoredKegiatanData(dataAll);
        renderKegiatanData();
        openKegiatanModal();
    }
}

async function deleteKegiatanItem(index) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    if (confirm("Apakah Anda yakin ingin menghapus transaksi ini?")) {
        const selectElem = document.getElementById('kegiatanSelect');
        if (!selectElem) return;
        const me = selectElem.value;
        const dataAll = getStoredKegiatanData();
        if (dataAll[me] && dataAll[me][index]) {
            const removedItem = dataAll[me][index];
            const targetId = removedItem.id
                ? String(removedItem.id)
                : `${me}_${index}_${removedItem.tgl || '0'}`;

            dataAll[me].splice(index, 1);
            localStorage.setItem('rt_kegiatan_data', JSON.stringify(dataAll));

            if (typeof initSupabaseClient === 'function') {
                const client = initSupabaseClient();
                if (client) {
                    try {
                        await client.from('kegiatan_laporan').delete().eq('id', targetId);
                    } catch (err) {
                        console.warn('Gagal menghapus transaksi kegiatan di Supabase:', err);
                    }
                }
            }
            if (typeof pushToSupabase === 'function') pushToSupabase();
            renderKegiatanData();
            if (typeof showToast === 'function') showToast("Transaksi berhasil dihapus.");
        }
    }
}

// --- APPROVAL KETUA RT & BADGE NOTIFIKASI ---
function prosesApprovalKegiatanItem(eventName, index, keputusan) {
    const dataAll = getStoredKegiatanData();
    if (!dataAll[eventName] || !dataAll[eventName][index]) return;

    const item = dataAll[eventName][index];
    const label = keputusan === 'approved' ? 'menyetujui' : 'menolak';

    if (confirm(`Apakah Anda yakin ingin ${label} pengeluaran dana kegiatan "${item.ket || item.nama}" sebesar Rp ${Number(item.jumlah).toLocaleString('id-ID')}?`)) {
        item.status = keputusan;
        item.approvedBy = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.name : 'Ketua RT';
        saveStoredKegiatanData(dataAll);
        renderKegiatanData();
        if (typeof showToast === 'function') {
            showToast(`Pengeluaran kegiatan telah ${keputusan === 'approved' ? 'disetujui' : 'ditolak'}.`, keputusan === 'approved' ? 'success' : 'warning');
        }
    }
}

function updatePendingKegiatanBadge() {
    const dataAll = getStoredKegiatanData();
    let totalPending = 0;
    Object.keys(dataAll).forEach(key => {
        const list = dataAll[key] || [];
        list.forEach(item => {
            if (item.jenis === 'pengeluaran' && item.status === 'pending') {
                totalPending++;
            }
        });
    });

    const navKegiatanBtn = document.getElementById('nav-kegiatan');
    if (navKegiatanBtn) {
        let badgeEl = document.getElementById('badge-pending-kegiatan-nav');
        if (!badgeEl) {
            badgeEl = document.createElement('span');
            badgeEl.id = 'badge-pending-kegiatan-nav';
            badgeEl.className = 'ml-auto px-2 py-0.5 text-[10px] font-bold bg-amber-500 text-white rounded-full';
            navKegiatanBtn.appendChild(badgeEl);
        }
        if (totalPending > 0) {
            badgeEl.innerText = totalPending + ' Pending';
            badgeEl.style.display = 'inline-block';
        } else {
            badgeEl.style.display = 'none';
        }
    }
}

// --- EXPORT CSV, CETAK PDF LAPORAN & kuitansi A5 ---
function downloadKegiatanCSV() {
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;
    const me = selectElem.value;
    const eventName = selectElem.options[selectElem.selectedIndex].text;
    const tahunElem = document.getElementById('tahunSelect');
    const tahunTerpilih = tahunElem ? tahunElem.value : 'semua';

    const dataAll = getStoredKegiatanData();
    let list = dataAll[me] || [];

    if (tahunTerpilih !== 'semua') {
        list = list.filter(item => {
            if (!item.tgl) return false;
            return item.tgl.startsWith(tahunTerpilih);
        });
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += `Laporan Kegiatan: ${eventName}\n\n`;
    csvContent += "Jenis,Tanggal,Nama Donatur / Item,Keterangan / PJ,Jumlah (Rp)\n";

    list.forEach(item => {
        const row = `"${item.jenis.toUpperCase()}","${item.tgl}","${item.nama}","${item.ket}","${item.jumlah}"`;
        csvContent += row + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Laporan_Kegiatan_${me}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function cetakPDFKegiatan() {
    const selectElem = document.getElementById('kegiatanSelect');
    const acaraKey = selectElem ? selectElem.value : '';
    const acaraNama = selectElem && selectElem.selectedIndex >= 0 ? selectElem.options[selectElem.selectedIndex].text : 'Laporan Kegiatan & Donasi Acara';
    const namaPanitia = getPanitiaAcaraByKey(acaraKey);

    const profilRT = JSON.parse(localStorage.getItem('rt_app_settings')) || {
        wilayah: "RT 02 / RW 02 Kelurahan Jati Kulon",
        ketuaRT: "Pak Budi Santoso",
        bendahara: "Ibu Ratna Pertiwi"
    };
    const usersList = JSON.parse(localStorage.getItem('rt_users')) || [];
    const userKetua = usersList.find(u => u.role === 'ketua' || (u.jabatan && u.jabatan.toLowerCase().includes('ketua')));
    const namaKetuaRT = userKetua ? userKetua.name : (profilRT.ketuaRT || "Pak Budi Santoso");
    const userBendahara = usersList.find(u => u.role === 'bendahara' || (u.jabatan && u.jabatan.toLowerCase().includes('bendahara')));
    const namaBendahara = userBendahara ? userBendahara.name : (profilRT.bendahara || "Ibu Ratna Pertiwi");

    const statIn = document.getElementById('statKegiatanPemasukan') ? document.getElementById('statKegiatanPemasukan').innerText : 'Rp 0';
    const statOut = document.getElementById('statKegiatanPengeluaran') ? document.getElementById('statKegiatanPengeluaran').innerText : 'Rp 0';
    const statSaldo = document.getElementById('statKegiatanSaldo') ? document.getElementById('statKegiatanSaldo').innerText : 'Rp 0';

    const tbodyIn = document.getElementById('tableKegiatanPemasukan');
    const tbodyOut = document.getElementById('tableKegiatanPengeluaran');

    const cleanRows = (tbody) => {
        if (!tbody) return '';
        const clone = tbody.cloneNode(true);
        const rows = Array.from(clone.querySelectorAll('tr'));
        let rowNum = 0;
        rows.forEach(tr => {
            const cells = Array.from(tr.children);
            if (cells.length === 1 && (cells[0].hasAttribute('colspan') || cells[0].innerText.toLowerCase().includes('belum ada'))) {
                cells[0].setAttribute('colspan', '5');
                return;
            }
            if (cells.length > 4) {
                cells.slice(4).forEach(td => td.remove());
            }
            rowNum += 1;
            const numTd = document.createElement('td');
            numTd.textContent = String(rowNum);
            numTd.style.textAlign = 'center';
            numTd.style.width = '40px';
            numTd.style.color = '#64748b';
            numTd.style.fontWeight = '600';
            tr.insertBefore(numTd, tr.firstElementChild);
        });
        return clone.innerHTML;
    };

    const rowsInHTML = cleanRows(tbodyIn);
    const rowsOutHTML = cleanRows(tbodyOut);

    const printWindow = window.open('', '_blank', 'width=900,height=750');
    if (!printWindow) {
        alert('Pop-up terblokir oleh browser. Izinkan pop-up untuk mencetak laporan.');
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title> </title>
            <style>
                @page {
                    size: auto;
                    margin: 0 14mm 14mm 14mm;
                    @top-left { content: none; display: none; }
                    @top-center { content: none; display: none; }
                    @top-right { content: none; display: none; }
                    @bottom-left { content: none; display: none; }
                    @bottom-center { content: none; display: none; }
                    @bottom-right {
                        content: "Halaman " counter(page) " dari " counter(pages);
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        font-size: 9pt;
                        color: #475569;
                    }
                }
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 12mm 25px 25px 25px; color: #1e293b; background: #fff; }
                .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #0284c7; padding-bottom: 10px; }
                .header h2 { margin: 0; color: #0f172a; font-size: 20px; }
                .header p { margin: 5px 0 0; color: #64748b; font-size: 14px; }
                .stats-grid { display: flex; gap: 15px; margin-bottom: 20px; }
                .stat-card { flex: 1; padding: 12px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; }
                .stat-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 4px; }
                .stat-val { font-size: 16px; font-weight: bold; }
                .val-in { color: #059669; }
                .val-out { color: #dc2626; }
                .val-saldo { color: #0284c7; }
                .tables-container { display: flex; flex-direction: column; gap: 18px; }
                .table-box { width: 100%; }
                .table-box h3 { font-size: 14px; margin-bottom: 10px; padding-bottom: 5px; border-bottom: 1px solid #cbd5e1; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 15px; font-size: 12px; }
                th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
                th { background-color: #f1f5f9; font-weight: 600; color: #334155; }
                .text-right { text-align: right; }
                .font-bold { font-weight: bold; }
                @media print {
                    @page {
                        size: auto;
                        margin: 0 14mm 14mm 14mm;
                        @top-left { content: none; display: none; }
                        @top-center { content: none; display: none; }
                        @top-right { content: none; display: none; }
                        @bottom-left { content: none; display: none; }
                        @bottom-center { content: none; display: none; }
                        @bottom-right {
                            content: "Halaman " counter(page) " dari " counter(pages);
                            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                            font-size: 9pt;
                            color: #475569;
                        }
                    }
                    body { padding: 10mm 0 0 0; margin: 0; }
                }
            </style>
        </head>
        <body onload="window.print(); window.close();">
            <div class="header">
                <h2>LAPORAN KEGIATAN & DONASI ACARA</h2>
                <p>Acara: <strong>${acaraNama}</strong></p>
            </div>
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-title">Total Donasi / Pemasukan</div>
                    <div class="stat-val val-in">${statIn}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-title">Total Pengeluaran Dana</div>
                    <div class="stat-val val-out">${statOut}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-title">Sisa Saldo Kegiatan</div>
                    <div class="stat-val val-saldo">${statSaldo}</div>
                </div>
            </div>
            <div class="tables-container">
                <div class="table-box">
                    <h3 style="color: #059669;">Pemasukan / Donasi Warga & Sponsor</h3>
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 40px; text-align: center;">No</th>
                                <th>Tanggal</th>
                                <th>Donatur / Sumber</th>
                                <th>Keterangan</th>
                                <th class="text-right">Jumlah</th>
                            </tr>
                        </thead>
                        <tbody>${rowsInHTML}</tbody>
                    </table>
                </div>
                <div class="table-box">
                    <h3 style="color: #dc2626;">Rincian Pengeluaran Dana</h3>
                    <table>
                        <thead>
                            <tr>
                                <th style="width: 40px; text-align: center;">No</th>
                                <th>Tanggal</th>
                                <th>Penerima</th>
                                <th>Keterangan</th>
                                <th class="text-right">Jumlah</th>
                            </tr>
                        </thead>
                        <tbody>${rowsOutHTML}</tbody>
                    </table>
                </div>
            </div>
            <div class="signature-section" style="margin-top: 32px; display: flex; justify-content: space-between; gap: 16px; text-align: center; page-break-inside: avoid;">
                <div class="sig-box" style="flex: 1;">
                    <p class="sig-role" style="font-size: 12px; color: #334155; margin-bottom: 58px; font-weight: 600;">Panitia Kegiatan</p>
                    <p class="sig-name" style="font-size: 12px; font-weight: 700; color: #0f172a; border-top: 1px solid #475569; display: inline-block; min-width: 160px; padding-top: 4px;">${namaPanitia}</p>
                </div>
                <div class="sig-box" style="flex: 1;">
                    <p class="sig-role" style="font-size: 12px; color: #334155; margin-bottom: 58px; font-weight: 600;">Bendahara</p>
                    <p class="sig-name" style="font-size: 12px; font-weight: 700; color: #0f172a; border-top: 1px solid #475569; display: inline-block; min-width: 160px; padding-top: 4px;">${namaBendahara}</p>
                </div>
                <div class="sig-box" style="flex: 1;">
                    <p class="sig-role" style="font-size: 12px; color: #334155; margin-bottom: 58px; font-weight: 600;">Ketua RT</p>
                    <p class="sig-name" style="font-size: 12px; font-weight: 700; color: #0f172a; border-top: 1px solid #475569; display: inline-block; min-width: 160px; padding-top: 4px;">${namaKetuaRT}</p>
                </div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
}

// --- FUNGSI 1: MEMBUKA MODAL PRATINJAU (PREVIEW) ---
function cetakkuitansiKegiatan(index) {
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;
    const me = selectElem.value;
    const eventName = selectElem.options[selectElem.selectedIndex].text;
    const dataAll = getStoredKegiatanData();
    const list = dataAll[me] || [];
    const item = list[index];

    if (!item) {
        alert('Data transaksi tidak ditemukan!');
        return;
    }

    const profilRT = JSON.parse(localStorage.getItem('rt_app_settings')) || {
        wilayah: "RT 02 / RW 02 Kelurahan Jati Kulon",
        ketuaRT: "Ikhsan Maushuf",
        bendahara: "Ibu Ratna Pertiwi"
    };

    const usersList = JSON.parse(localStorage.getItem('rt_users')) || [];
    const userKetua = usersList.find(u => u.role === 'ketua' || (u.jabatan && u.jabatan.toLowerCase().includes('ketua')));
    const namaKetuaRT = userKetua ? userKetua.name : (profilRT.ketuaRT || "Ikhsan Maushuf");

    const userBendahara = usersList.find(u => u.role === 'bendahara' || (u.jabatan && u.jabatan.toLowerCase().includes('bendahara')));
    const namaBendahara = userBendahara ? userBendahara.name : (profilRT.bendahara || "Ibu Ratna Pertiwi");

    const isPemasukan = item.jenis === 'pemasukan';
    const statusApproval = item.status || 'approved';
    const isPenerimaApproved = Boolean(item.penerimaApproved);
    const kodePrefix = isPemasukan ? "KW-IN" : "KW-OUT";
    const judulkuitansi = isPemasukan ? 'KUITANSI PENERIMAAN' : 'KUITANSI PENGELUARAN';
    const nomorkuitansi = `${kodePrefix}/${new Date().getFullYear()}/${String(index + 1).padStart(3, '0')}`;
    const tanggalCetak = item.tgl
        ? new Date(item.tgl).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    const terbilang = (n) => {
        n = Math.floor(Math.abs(Number(n) || 0));
        if (n === 0) return "Nol";
        const bilangan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
        if (n < 12) return bilangan[n];
        if (n < 20) return terbilang(n - 10) + " Belas";
        if (n < 100) return (terbilang(Math.floor(n / 10)) + " Puluh " + terbilang(n % 10)).trim();
        if (n < 200) return ("Seratus " + terbilang(n - 100)).trim();
        if (n < 1000) return (terbilang(Math.floor(n / 100)) + " Ratus " + terbilang(n % 100)).trim();
        if (n < 2000) return ("Seribu " + terbilang(n - 1000)).trim();
        if (n < 1000000) return (terbilang(Math.floor(n / 1000)) + " Ribu " + terbilang(n % 1000)).trim();
        if (n < 1000000000) return (terbilang(Math.floor(n / 1000000)) + " Juta " + terbilang(n % 1000000)).trim();
        return n.toString();
    };

    const formatRupiahkuitansi = (angka) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
    };

    // Bersihkan modal preview sebelumnya jika ada
    let existingModal = document.getElementById('modalPreviewkuitansiRT');
    if (existingModal) existingModal.remove();

    // Buat elemen modal pratinjau di DOM
    const modalDiv = document.createElement('div');
    modalDiv.id = 'modalPreviewkuitansiRT';
    modalDiv.className = 'fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto';
    
    modalDiv.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200">
            <!-- Modal Header -->
            <div class="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div class="flex items-center gap-2">
                    <div class="p-2 bg-sky-100 text-sky-600 rounded-lg">
                        <i class="fa-solid fa-receipt text-lg"></i>
                    </div>
                    <h3 class="font-bold text-slate-800 text-base">Tanda Bukti ${isPemasukan ? 'Penerimaan Uang' : 'Pengeluaran Uang'} (kuitansi RT)</h3>
                </div>
                <div class="flex items-center gap-2">
                    <!-- Dropdown Menu Kirim WA / Telegram -->
                    <div class="relative">
                        <button onclick="toggleShareDropdown(event)" class="inline-flex items-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-sm transition">
                            <i class="fa-solid fa-share-nodes"></i> Kirim Gambar <i class="fa-solid fa-chevron-down text-[10px]"></i>
                        </button>
                        <div id="shareDropdownMenu" class="absolute right-0 mt-1 w-48 bg-white border border-slate-100 rounded-xl shadow-lg py-1 hidden z-50">
                            <button onclick="sharekuitansiAsImage('whatsapp', ${index})" class="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium">
                                <i class="fa-brands fa-whatsapp text-emerald-600 text-base"></i> WhatsApp (Gambar)
                            </button>
                            <button onclick="sharekuitansiAsImage('telegram', ${index})" class="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 font-medium">
                                <i class="fa-brands fa-telegram text-sky-500 text-base"></i> Telegram (Gambar)
                            </button>
                        </div>
                    </div>

                    <button onclick="jalankanCetakkuitansiFinal(${index})" class="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-sm transition">
                        <i class="fa-solid fa-print"></i> Cetak kuitansi
                    </button>
                    <button onclick="document.getElementById('modalPreviewkuitansiRT').remove()" class="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition">
                        <i class="fa-solid fa-xmark text-lg"></i>
                    </button>
                </div>
            </div>

            <!-- Modal Body (Preview Card) -->
            <div class="p-6 sm:p-8 bg-slate-100/50 max-h-[85vh] overflow-y-auto">
                <div id="kuitansiCardElement" class="bg-white border-2 border-slate-800 rounded-xl p-6 sm:p-8 shadow-sm relative">
                    <div class="flex justify-between items-start border-b-2 border-double border-slate-800 pb-4 mb-6">
                        <div>
                            <h2 class="text-base sm:text-lg font-black tracking-wide text-slate-900 uppercase">RUKUN TETANGGA ${profilRT.wilayah}</h2>
                            <p class="text-xs text-slate-600 mt-0.5">Panitia Pelaksana Kegiatan: <strong>${eventName}</strong></p>
                        </div>
                        <div class="text-right">
                            <span class="inline-block px-3 py-1 ${isPemasukan ? 'bg-emerald-50 text-emerald-700 border border-emerald-600' : 'bg-rose-50 text-rose-700 border border-rose-600'} font-extrabold text-[11px] rounded uppercase tracking-wider">${isPemasukan ? 'KUITANSI PENERIMAAN' : 'KUITANSI PENGELUARAN'}</span>
                            <p class="text-xs font-mono text-slate-600 mt-1.5">No: <strong>${nomorkuitansi}</strong> | Tgl: ${tanggalCetak}</p>
                        </div>
                    </div>

                    <div class="space-y-3 text-sm text-slate-700 mb-6">
                        <div class="flex border-b border-dashed border-slate-200 pb-2">
                            <span class="w-44 font-bold text-slate-800">${isPemasukan ? 'Telah Terima Dari' : 'Dibayarkan Kepada'}</span>
                            <span class="w-4 font-bold text-slate-800">:</span>
                            <span class="flex-1 font-bold text-slate-900">${item.nama}</span>
                        </div>
                        <div class="flex border-b border-dashed border-slate-200 pb-2 items-center">
                            <span class="w-44 font-bold text-slate-800">Jumlah Uang</span>
                            <span class="w-4 font-bold text-slate-800">:</span>
                            <span class="flex-1 font-extrabold text-emerald-600 text-lg font-mono">${formatRupiahkuitansi(item.jumlah)}</span>
                        </div>
                        <div class="flex border-b border-dashed border-slate-200 pb-2">
                            <span class="w-44 font-bold text-slate-800">Terbilang</span>
                            <span class="w-4 font-bold text-slate-800">:</span>
                            <span class="flex-1 italic font-semibold text-slate-800 bg-slate-50 p-2 rounded border-l-2 border-emerald-500"># ${terbilang(item.jumlah)} Rupiah #</span>
                        </div>
                        <div class="flex border-b border-dashed border-slate-200 pb-2">
                            <span class="w-44 font-bold text-slate-800">Untuk Keperluan</span>
                            <span class="w-4 font-bold text-slate-800">:</span>
                            <span class="flex-1 text-slate-800">${item.ket ? item.ket : (isPemasukan ? `Donasi / Partisipasi Kegiatan ${eventName}` : `Biaya Operasional Kegiatan ${eventName}`)}</span>
                        </div>
                    </div>

                    <!-- Stamp & Signature Grid -->
                    <div class="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 text-center text-xs">
                        <!-- 1. Penerima Dana (Klik Approval Interaktif & Auto-Save) -->
                        <div class="flex flex-col items-center">
                            <p class="text-slate-600 font-medium mb-1">${isPemasukan ? 'Penyetor / Donatur,' : 'Penerima Uang,'}</p>
                            <div id="previewStampPenerima" data-approved="${isPenerimaApproved}" onclick="togglePreviewStampPenerima(this, '${me}', ${index})" class="my-2 cursor-pointer inline-block px-3 py-1.5 text-[10px] font-extrabold uppercase rounded border-2 border-dashed ${isPenerimaApproved ? 'border-emerald-500 bg-emerald-50 text-emerald-700' : 'border-amber-500 bg-amber-50 text-amber-700'} transform -rotate-3 hover:scale-105 transition shadow-xs select-none">
                                ${isPenerimaApproved ? '✔ APROVAL' : '⏳ KLIK APROVAL'}
                            </div>
                            <div class="w-full border-t border-slate-400 mt-2 pt-1 font-bold text-slate-900">
                                (${item.nama || 'Donatur'})
                            </div>
                        </div>

                        <!-- 2. Bendahara -->
                        <div class="flex flex-col items-center">
                            <p class="text-slate-600 font-medium mb-1">Bendahara Kegiatan / RT,</p>
                            <div class="my-2 inline-block px-3 py-1.5 text-[10px] font-extrabold uppercase rounded border-2 border-dashed border-blue-500 bg-blue-50 text-blue-700 transform -rotate-3 select-none">
                                ✒️ CREATED BY
                            </div>
                            <div class="w-full border-t border-slate-400 mt-2 pt-1 font-bold text-slate-900">
                                (${namaBendahara})
                            </div>
                        </div>

                        <!-- 3. Ketua RT -->
                        <div class="flex flex-col items-center">
                            <p class="text-slate-600 font-medium mb-1">Mengetahui,<br>Ketua RT</p>
                            <div class="my-2 inline-block px-3 py-1.5 text-[10px] font-extrabold uppercase rounded border-2 border-dashed ${statusApproval === 'pending' ? 'border-amber-500 bg-amber-50 text-amber-700' : 'border-emerald-500 bg-emerald-50 text-emerald-700'} transform -rotate-3 select-none">
                                ${statusApproval === 'pending' ? '⏳ WAIT APROVAL' : '✔ APROVAL'}
                            </div>
                            <div class="w-full border-t border-slate-400 mt-2 pt-1 font-bold text-slate-900">
                                (${namaKetuaRT})
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modalDiv);
}

// --- FUNGSI SHARE DROPDOWN & KONVERSI GAMBAR (HTML2CANVAS) ---
function toggleShareDropdown(event) {
    event.stopPropagation();
    const dropdown = document.getElementById('shareDropdownMenu');
    if (dropdown) {
        dropdown.classList.toggle('hidden');
    }
}

document.addEventListener('click', function() {
    const dropdown = document.getElementById('shareDropdownMenu');
    if (dropdown && !dropdown.classList.contains('hidden')) {
        dropdown.classList.add('hidden');
    }
});

async function sharekuitansiAsImage(platform, index) {
    const cardEl = document.getElementById('kuitansiCardElement');
    if (!cardEl) return;

    if (typeof showToast === 'function') {
        showToast('Sedang merender kuitansi menjadi gambar...', 'info');
    }

    // Pastikan library html2canvas tersedia (muat otomatis via CDN jika belum ada)
    if (typeof html2canvas === 'undefined') {
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    try {
        const canvas = await html2canvas(cardEl, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
        canvas.toBlob(async (blob) => {
            if (!blob) {
                alert('Gagal membuat gambar kuitansi.');
                return;
            }

            const fileName = `kuitansi_RT_${index + 1}.png`;
            const file = new File([blob], fileName, { type: 'image/png' });

            const selectElem = document.getElementById('kegiatanSelect');
            const eventName = selectElem ? selectElem.options[selectElem.selectedIndex].text : '';
            const dataAll = getStoredKegiatanData();
            const item = (dataAll[selectElem.value] || [])[index];
            const caption = `*kuitansi RT*\nAcara: ${eventName}\nTanggal: ${item.tgl}\nNama: ${item.nama}\nJumlah: Rp ${Number(item.jumlah).toLocaleString('id-ID')}`;

            // Coba gunakan Web Share API (bisa kirim file langsung ke WA/Telegram jika didukung device)
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        files: [file],
                        title: 'kuitansi RT',
                        text: caption
                    });
                    return;
                } catch (err) {
                    if (err.name !== 'AbortError') console.log('Share API fallback:', err);
                }
            }

            // Fallback: Download otomatis gambar & buka chat
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = fileName;
            link.click();

            if (platform === 'whatsapp') {
                window.open(`https://wa.me/?text=${encodeURIComponent(caption + "\n\n(Gambar kuitansi telah diunduh, silakan lampirkan file gambar tersebut)")}`, '_blank');
            } else if (platform === 'telegram') {
                window.open(`https://t.me/share/url?url=&text=${encodeURIComponent(caption + "\n\n(Gambar kuitansi telah diunduh)")}`, '_blank');
            }

            if (typeof showToast === 'function') {
                showToast('Gambar kuitansi berhasil diunduh!');
            }
        }, 'image/png');
    } catch (error) {
        console.error('Error generating image:', error);
        alert('Terjadi kesalahan saat mengonversi kuitansi menjadi gambar.');
    }
}

// --- FUNGSI TOGGLE STAMP PENERIMA DI MODAL PREVIEW & SIMPAN OTOMATIS ---
function togglePreviewStampPenerima(el, eventKey, index) {
    const isNowApproved = el.dataset.approved !== "true";
    el.dataset.approved = String(isNowApproved);

    if (isNowApproved) {
        el.className = "my-2 cursor-pointer inline-block px-3 py-1.5 text-[10px] font-extrabold uppercase rounded border-2 border-dashed border-emerald-500 bg-emerald-50 text-emerald-700 transform -rotate-3 hover:scale-105 transition shadow-xs select-none";
        el.innerHTML = "✔ APROVAL";
    } else {
        el.className = "my-2 cursor-pointer inline-block px-3 py-1.5 text-[10px] font-extrabold uppercase rounded border-2 border-dashed border-amber-500 bg-amber-50 text-amber-700 transform -rotate-3 hover:scale-105 transition shadow-xs select-none";
        el.innerHTML = "⏳ KLIK APROVAL";
    }

    // Simpan otomatis status approval penerima ke localStorage
    const dataAll = getStoredKegiatanData();
    if (dataAll[eventKey] && dataAll[eventKey][index]) {
        dataAll[eventKey][index].penerimaApproved = isNowApproved;
        dataAll[eventKey][index].penerimaApprovedAt = isNowApproved ? new Date().toISOString() : null;
        saveStoredKegiatanData(dataAll);

        if (typeof showToast === 'function') {
            showToast(
                isNowApproved ? 'Approval penerima otomatis tersimpan!' : 'Status approval penerima dibatalkan.',
                isNowApproved ? 'success' : 'info'
            );
        }
    }
}

// --- FUNGSI 2: EKSEKUSI CETAK FINAL SETELAH DISETUJUI DI PREVIEW ---
function jalankanCetakkuitansiFinal(index) {
    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem) return;
    const me = selectElem.value;
    const eventName = selectElem.options[selectElem.selectedIndex].text;
    const dataAll = getStoredKegiatanData();
    const list = dataAll[me] || [];
    const item = list[index];

    if (!item) return;

    const previewStamp = document.getElementById('previewStampPenerima');
    const isPenerimaApproved = previewStamp
        ? previewStamp.dataset.approved === "true"
        : Boolean(item.penerimaApproved);

    const profilRT = JSON.parse(localStorage.getItem('rt_app_settings')) || {
        wilayah: "RT 02 / RW 02 Kelurahan Jati Kulon",
        ketuaRT: "Ikhsan Maushuf",
        bendahara: "Ibu Ratna Pertiwi"
    };

    const usersList = JSON.parse(localStorage.getItem('rt_users')) || [];
    const userKetua = usersList.find(u => u.role === 'ketua' || (u.jabatan && u.jabatan.toLowerCase().includes('ketua')));
    const namaKetuaRT = userKetua ? userKetua.name : (profilRT.ketuaRT || "Ikhsan Maushuf");

    const userBendahara = usersList.find(u => u.role === 'bendahara' || (u.jabatan && u.jabatan.toLowerCase().includes('bendahara')));
    const namaBendahara = userBendahara ? userBendahara.name : (profilRT.bendahara || "Ibu Ratna Pertiwi");

    const isPemasukan = item.jenis === 'pemasukan';
    const statusApproval = item.status || 'approved';
    const kodePrefix = isPemasukan ? "KW-IN" : "KW-OUT";
    const judulkuitansi = isPemasukan ? 'KUITANSI PENERIMAAN' : 'KUITANSI PENGELUARAN';
    const nomorkuitansi = `${kodePrefix}/${new Date().getFullYear()}/${String(index + 1).padStart(3, '0')}`;
    const tanggalCetak = item.tgl
        ? new Date(item.tgl).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        : new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

    const terbilang = (n) => {
        n = Math.floor(Math.abs(Number(n) || 0));
        if (n === 0) return "Nol";
        const bilangan = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
        if (n < 12) return bilangan[n];
        if (n < 20) return terbilang(n - 10) + " Belas";
        if (n < 100) return (terbilang(Math.floor(n / 10)) + " Puluh " + terbilang(n % 10)).trim();
        if (n < 200) return ("Seratus " + terbilang(n - 100)).trim();
        if (n < 1000) return (terbilang(Math.floor(n / 100)) + " Ratus " + terbilang(n % 100)).trim();
        if (n < 2000) return ("Seribu " + terbilang(n - 1000)).trim();
        if (n < 1000000) return (terbilang(Math.floor(n / 1000)) + " Ribu " + terbilang(n % 1000)).trim();
        if (n < 1000000000) return (terbilang(Math.floor(n / 1000000)) + " Juta " + terbilang(n % 1000000)).trim();
        return n.toString();
    };

    const formatRupiahkuitansi = (angka) => {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(angka);
    };

    const accentColor = isPemasukan ? "#059669" : "#e11d48";
    const bgBadge = isPemasukan ? "#ecfdf5" : "#fff1f2";

    const printWindow = window.open('', '_blank', 'width=850,height=650');
    if (!printWindow) {
        alert('Pop-up terblokir oleh browser. Izinkan pop-up untuk mencetak kuitansi.');
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
            <meta charset="UTF-8">
            <title>${judulkuitansi} - ${item.nama}</title>
            <style>
                @page { size: A5 landscape; margin: 8mm; }
                * { box-sizing: border-box; }
                body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #1e293b; margin: 0; padding: 12px; background: #fff; }
                .kuitansi-wrapper { border: 2px solid #1e293b; border-radius: 8px; padding: 18px 22px; position: relative; }
                .kop-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px double #1e293b; padding-bottom: 10px; margin-bottom: 14px; }
                .kop-kiri h2 { margin: 0; font-size: 15px; font-weight: 800; letter-spacing: 0.5px; color: #0f172a; text-transform: uppercase; }
                .kop-kiri p { margin: 3px 0 0; font-size: 11px; color: #475569; }
                .kop-kanan { text-align: right; }
                .badge-jenis { display: inline-block; padding: 4px 10px; font-size: 11px; font-weight: 800; color: ${accentColor}; background-color: ${bgBadge}; border: 1.5px solid ${accentColor}; border-radius: 4px; letter-spacing: 0.4px; }
                .meta-no { margin-top: 5px; font-size: 11px; font-family: monospace; color: #334155; }
                .detail-table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
                .detail-table td { padding: 6px 4px; vertical-align: top; border-bottom: 1px dotted #cbd5e1; }
                .detail-table tr:last-child td { border-bottom: none; }
                .col-label { width: 175px; font-weight: 700; color: #334155; }
                .col-sep { width: 14px; font-weight: 700; }
                .terbilang-box { background: #f8fafc; border-left: 3px solid ${accentColor}; padding: 5px 10px; font-style: italic; font-weight: 600; color: #0f172a; }
                .nominal-row { margin-top: 10px; display: flex; align-items: center; justify-content: space-between; background: #f8fafc; border: 1.5px solid #cbd5e1; border-radius: 6px; padding: 8px 14px; }
                .nominal-label { font-size: 12px; font-weight: 700; text-transform: uppercase; color: #475569; }
                .nominal-value { font-size: 17px; font-weight: 800; font-family: 'Courier New', monospace; color: ${accentColor}; }
                
                .ttd-grid { display: flex; justify-content: space-between; margin-top: 18px; text-align: center; font-size: 11px; }
                .ttd-box { width: 31%; display: flex; flex-direction: column; align-items: center; }
                .ttd-title { color: #475569; margin: 0 0 4px 0; line-height: 1.35; }
                .ttd-space { height: 4px; }
                .ttd-name { font-weight: 700; color: #0f172a; border-top: 1px solid #334155; display: inline-block; padding-top: 3px; min-width: 140px; margin-top: 4px; }
                
                .stamp {
                    display: inline-block;
                    padding: 4px 10px;
                    font-size: 10px;
                    font-weight: 800;
                    text-transform: uppercase;
                    border-radius: 4px;
                    transform: rotate(-3deg);
                    letter-spacing: 0.5px;
                    margin: 4px 0;
                }
                .stamp-blue { color: #1d4ed8; background-color: #eff6ff; border: 2px dashed #3b82f6; }
                .stamp-orange { color: #b45309; background-color: #fffbeb; border: 2px dashed #f59e0b; }
                .stamp-green { color: #047857; background-color: #ecfdf5; border: 2px dashed #10b981; }
                @media print { body { padding: 0; } .kuitansi-wrapper { border: 2px solid #000; } }
            </style>
        </head>
        <body>
            <div class="kuitansi-wrapper">
                <div class="kop-header">
                    <div class="kop-kiri">
                        <h2>PENGURUS ${profilRT.wilayah}</h2>
                        <p>Panitia Pelaksana Kegiatan: <strong>${eventName}</strong></p>
                    </div>
                    <div class="kop-kanan">
                        <div class="badge-jenis">${judulkuitansi}</div>
                        <div class="meta-no">No: <strong>${nomorkuitansi}</strong> | Tgl: ${tanggalCetak}</div>
                    </div>
                </div>
                <table class="detail-table">
                    <tr>
                        <td class="col-label">${isPemasukan ? 'Telah Terima Dari' : 'Dibayarkan Kepada'}</td>
                        <td class="col-sep">:</td>
                        <td><strong>${item.nama}</strong></td>
                    </tr>
                    <tr>
                        <td class="col-label">Uang Sejumlah</td>
                        <td class="col-sep">:</td>
                        <td><div class="terbilang-box"># ${terbilang(item.jumlah)} Rupiah #</div></td>
                    </tr>
                    <tr>
                        <td class="col-label">${isPemasukan ? 'Untuk Penerimaan / Donasi' : 'Untuk Pembayaran'}</td>
                        <td class="col-sep">:</td>
                        <td>${item.ket ? item.ket : (isPemasukan ? `Donasi / Partisipasi Kegiatan ${eventName}` : `Biaya Operasional Kegiatan ${eventName}`)}</td>
                    </tr>
                </table>
                <div class="nominal-row">
                    <span class="nominal-label">Total Nominal Transaksi</span>
                    <span class="nominal-value">${formatRupiahkuitansi(item.jumlah)}</span>
                </div>
                <div class="ttd-grid">
                    <div class="ttd-box">
                        <p class="ttd-title">${isPemasukan ? 'Penyetor / Donatur,' : 'Penerima Uang,'}</p>
                        <div class="ttd-space"></div>
                        ${
                            isPenerimaApproved
                            ? `<div class="stamp stamp-green">✔ APROVAL</div>`
                            : `<div class="stamp stamp-orange">⏳ KLIK APROVAL</div>`
                        }
                        <div class="ttd-space"></div>
                        <span class="ttd-name">${item.nama || 'Donatur'}</span>
                    </div>

                    <div class="ttd-box">
                        <p class="ttd-title">Bendahara Kegiatan / RT,</p>
                        <div class="ttd-space"></div>
                        <div class="stamp stamp-blue">
                            ✒️ CREATED BY
                        </div>
                        <div class="ttd-space"></div>
                        <span class="ttd-name">${namaBendahara}</span>
                    </div>

                    <div class="ttd-box">
                        <p class="ttd-title">Mengetahui,<br>Ketua RT</p>
                        <div class="ttd-space"></div>
                        ${
                            statusApproval === 'pending'
                            ? `<div class="stamp stamp-orange">⏳ WAIT APROVAL</div>`
                            : `<div class="stamp stamp-green">✔ APROVAL</div>`
                        }
                        <div class="ttd-space"></div>
                        <span class="ttd-name">${namaKetuaRT}</span>
                    </div>
                </div>
            </div>

            <script>
                setTimeout(function() {
                    window.focus();
                    window.print();
                }, 300);
            </script>
        </body>
        </html>
    `);
    printWindow.document.close();

    const previewModal = document.getElementById('modalPreviewkuitansiRT');
    if (previewModal) previewModal.remove();
}

// --- INISIALISASI OTOMATIS MODUL ---
function initLaporanKegiatanModule() {
    populateAcaraDropdown();
    renderKegiatanData();
    updatePendingKegiatanBadge();
}

function triggerImportKegiatanCSV() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    const input = document.getElementById('import-kegiatan-file');
    if (input) {
        input.value = '';
        input.click();
    }
}

function importKegiatanFromCSV(event) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('kegiatan')) return;
    const file = event.target.files?.[0];
    if (!file) return;

    const selectElem = document.getElementById('kegiatanSelect');
    if (!selectElem || !selectElem.value) return;
    const acaraKey = selectElem.value;

    const reader = new FileReader();
    reader.onload = function(e) {
        const rows = typeof parseCSVRows === 'function' ? parseCSVRows(e.target.result) : [];
        const dataAll = getStoredKegiatanData();
        if (!dataAll[acaraKey]) dataAll[acaraKey] = [];

        const parsedTx = [];
        rows.forEach(cols => {
            const jenisRaw = (cols[0] || '').toLowerCase();
            if (jenisRaw !== 'pemasukan' && jenisRaw !== 'pengeluaran') return;

            const jumlah = parseInt(String(cols[4] || '0').replace(/[^\d]/g, ''), 10) || 0;
            if (jumlah <= 0) return;

            parsedTx.push({
                jenis: jenisRaw,
                tgl: cols[1] || new Date().toISOString().split('T')[0],
                nama: cols[2] || 'Donatur / Penerima',
                ket: cols[3] || '',
                jumlah,
                status: 'approved',
                penerimaApproved: false
            });
        });

        if (!parsedTx.length) {
            if (typeof showToast === 'function') showToast('Tidak ada baris transaksi kegiatan yang valid.', 'error');
            return;
        }

        if (typeof confirmImportSummary === 'function' && !confirmImportSummary(
            'Laporan Kegiatan',
            `Jumlah transaksi valid: ${parsedTx.length} baris ke kegiatan terpilih.`
        )) {
            return;
        }

        let count = 0;
        parsedTx.forEach(tx => {
            dataAll[acaraKey].push(tx);
            count++;
        });

        saveStoredKegiatanData(dataAll);
        renderKegiatanData();
        if (typeof showToast === 'function') {
            showToast(`Import ${count} transaksi kegiatan berhasil!`);
        }
    };
    reader.readAsText(file, 'UTF-8');
}
