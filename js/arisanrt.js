// ==================== PENGELOLA TAHUN & MATRIKS ARISAN RT ====================

function getSelectedArisanYear() {
    const select = document.getElementById('arisan-filter-tahun');
    return select ? select.value : '2026';
}

function loadArisanMatrixForYear(tahun) {
    const key = `rt_arisan_matrix_${tahun}`;
    const saved = localStorage.getItem(key);
    if (saved) {
        return JSON.parse(saved);
    }
    const base = JSON.parse(localStorage.getItem('rt_arisan_matrix')) || initialArisanMatrix;
    if (tahun === '2026') return base;
    return base.map(m => ({
        wargaId: m.wargaId,
        nominal: m.nominal || 5000,
        months: { jan: "", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" }
    }));
}

function saveArisanMatrixForYear(tahun, data) {
    localStorage.setItem(`rt_arisan_matrix_${tahun}`, JSON.stringify(data));
    if (tahun === '2026') {
        localStorage.setItem('rt_arisan_matrix', JSON.stringify(data));
        dataArisanMatrix = data;
    }
    if (typeof pushToSupabase === 'function') pushToSupabase();
}

// ==================== MODAL & KELOLA PESERTA ARISAN ====================
function openArisanPesertaModal() {
    if (typeof populateDropdowns === 'function') populateDropdowns();
    const modal = document.getElementById('modal-arisan-peserta');
    if (modal) modal.classList.remove('hidden');
}

function closeArisanPesertaModal() {
    const modal = document.getElementById('modal-arisan-peserta');
    if (modal) modal.classList.add('hidden');
}

function handleAddArisanPeserta(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) return;
    const wargaId = parseInt(document.getElementById('arisan-modal-warga-select').value);
    const nominal = parseInt(document.getElementById('arisan-modal-nominal').value) || 5000;

    if (!wargaId) {
        alert("Pilih warga terlebih dahulu.");
        return;
    }

    const selectedYear = getSelectedArisanYear();
    const activeMatrix = loadArisanMatrixForYear(selectedYear);

    activeMatrix.push({
        wargaId: wargaId,
        nominal: nominal,
        months: { jan: "", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" }
    });

    saveArisanMatrixForYear(selectedYear, activeMatrix);
    renderArisanTable();
    if (typeof populateDropdowns === 'function') populateDropdowns();
    if (typeof renderDashboardStats === 'function') renderDashboardStats();
    closeArisanPesertaModal();
    const form = document.getElementById('arisan-modal-form');
    if (form) form.reset();
    if (typeof showToast === 'function') showToast('Peserta arisan baru berhasil ditambahkan!');
}

function deleteArisanPeserta(wargaId) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) return;
    if (confirm("Keluarkan warga ini dari daftar peserta arisan?")) {
        const selectedYear = getSelectedArisanYear();
        let activeMatrix = loadArisanMatrixForYear(selectedYear);
        activeMatrix = activeMatrix.filter(a => a.wargaId !== wargaId);
        saveArisanMatrixForYear(selectedYear, activeMatrix);
        renderArisanTable();
        if (typeof populateDropdowns === 'function') populateDropdowns();
        if (typeof renderDashboardStats === 'function') renderDashboardStats();
        if (typeof showToast === 'function') showToast('Peserta arisan berhasil dikeluarkan.');
    }
}

let pendingArisanMatrixChange = null;
let _lastArisanErrorSignature = '';
let _lastArisanErrorAt = 0;

function showArisanInvalidFormatNotice(namaWarga, bulanKey, year) {
    const sig = `${year}_${bulanKey}_${namaWarga}`;
    const now = Date.now();
    if (_lastArisanErrorSignature === sig && (now - _lastArisanErrorAt) < 1200) {
        return;
    }
    _lastArisanErrorSignature = sig;
    _lastArisanErrorAt = now;

    if (typeof tampilkanNotifMatriks === 'function') {
        tampilkanNotifMatriks({
            type: 'error',
            namaWarga,
            bulanKey,
            year,
            customMessage: 'Format input tidak valid! Gunakan angka <strong>01–12</strong> atau ketik <strong>libur</strong>.'
        });
    } else if (typeof showToast === 'function') {
        showToast('Format input tidak valid! Gunakan angka 01–12 atau ketik "libur".', 'error');
    }
}

function openArisanBulanConfirmModal(payload) {
    pendingArisanMatrixChange = payload;
    const namaBulan = (typeof NAMA_BULAN_IURAN !== 'undefined' && NAMA_BULAN_IURAN[payload.bulanKey])
        ? NAMA_BULAN_IURAN[payload.bulanKey]
        : String(payload.bulanKey).toUpperCase();

    if (typeof bukaPopupKonfirmasi === 'function') {
        bukaPopupKonfirmasi({
            popupId: 'modal-arisan-bulan-confirm',
            judul: 'Konfirmasi Perubahan Arisan Bulanan',
            keterangan: `Periksa kembali pengisian kolom <strong>${namaBulan} ${payload.year}</strong> untuk warga <strong>${payload.namaWarga}</strong>:`,
            accent: 'amber',
            beforeText: payload.beforeDisplay,
            afterText: payload.afterDisplay,
            onCancel: () => {
                pendingArisanMatrixChange = null;
                if (payload.inputElement) {
                    payload.inputElement.value = payload.beforeFormatted;
                    payload.inputElement.setAttribute('data-val', payload.beforeFormatted);
                }
                if (typeof tampilkanNotifMatriks === 'function') {
                    tampilkanNotifMatriks({
                        type: 'warning',
                        title: 'Perubahan Bulan Dibatalkan',
                        namaWarga: payload.namaWarga,
                        bulanKey: payload.bulanKey,
                        year: payload.year,
                        customMessage: `Perubahan arisan bulan <strong>${payload.bulanKey.toUpperCase()}</strong> untuk <strong>${payload.namaWarga}</strong> dibatalkan (tetap <strong>${payload.beforeDisplay}</strong>).`
                    });
                }
            },
            onConfirm: () => {
                pendingArisanMatrixChange = null;
                const activeMatrix = loadArisanMatrixForYear(payload.year);
                const item = activeMatrix.find(m => m.wargaId === payload.wargaId);
                if (!item) return;

                if (!item.months) item.months = {};
                item.months[payload.bulanKey] = payload.afterFormatted;
                saveArisanMatrixForYear(payload.year, activeMatrix);

                renderArisanTable();
                if (typeof renderDashboardArisanPreview === 'function') {
                    renderDashboardArisanPreview();
                }

                if (typeof tampilkanNotifMatriks === 'function') {
                    tampilkanNotifMatriks({
                        type: 'success',
                        namaWarga: payload.namaWarga,
                        bulanKey: payload.bulanKey,
                        year: payload.year,
                        beforeVal: payload.beforeDisplay,
                        afterVal: payload.afterDisplay
                    });
                } else if (typeof showToast === 'function') {
                    showToast(`Data arisan (${payload.year}) berhasil diperbarui!`);
                }
            }
        });
    } else {
        const activeMatrix = loadArisanMatrixForYear(payload.year);
        const item = activeMatrix.find(m => m.wargaId === payload.wargaId);
        if (!item) return;
        if (!item.months) item.months = {};
        item.months[payload.bulanKey] = payload.afterFormatted;
        saveArisanMatrixForYear(payload.year, activeMatrix);
        renderArisanTable();
        if (typeof renderDashboardArisanPreview === 'function') {
            renderDashboardArisanPreview();
        }
        if (typeof showToast === 'function') {
            showToast(`Data arisan (${payload.year}) berhasil diperbarui!`);
        }
    }
}

function updateBulanArisanInput(wargaId, bulanKey, inputElement) {
    if (!inputElement) return;
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) return;
    if (document.querySelector('[data-popup-konfirmasi="true"]')) return;

    const rawVal = String(inputElement.value || '').trim();
    const regexValidasi = /^$|^(0?[1-9]|1[0-2])$|^libur$/i;

    const selectedYear = getSelectedArisanYear();
    const activeMatrix = loadArisanMatrixForYear(selectedYear);
    const item = activeMatrix.find(m => m.wargaId === wargaId);
    const warga = typeof dataWarga !== 'undefined' ? dataWarga.find(w => w.id === wargaId) : null;
    const namaWarga = warga ? warga.nama : `Warga ID ${wargaId}`;

    const currentFormatted = (item && item.months) ? String(item.months[bulanKey] || '') : '';

    if (!regexValidasi.test(rawVal)) {
        inputElement.value = currentFormatted;
        showArisanInvalidFormatNotice(namaWarga, bulanKey, selectedYear);
        return;
    }

    let formattedVal = rawVal;
    if (rawVal !== '' && rawVal.toLowerCase() !== 'libur') {
        formattedVal = rawVal.padStart(2, '0');
    } else if (rawVal.toLowerCase() === 'libur') {
        formattedVal = 'libur';
    }

    if (formattedVal === currentFormatted) {
        inputElement.value = currentFormatted;
        return;
    }

    openArisanBulanConfirmModal({
        wargaId,
        namaWarga,
        bulanKey,
        year: selectedYear,
        beforeFormatted: currentFormatted,
        afterFormatted: formattedVal,
        beforeDisplay: currentFormatted !== '' ? currentFormatted : '(Kosong)',
        afterDisplay: formattedVal !== '' ? formattedVal : '(Kosong)',
        inputElement
    });
}

// ==================== RENDER TABEL MATRIKS ARISAN RT ====================
function renderArisanTable() {
    if (typeof populateYearDropdowns === 'function') populateYearDropdowns();
    const tbody = document.getElementById('arisan-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    const selectedYear = getSelectedArisanYear();
    const activeMatrix = loadArisanMatrixForYear(selectedYear);

    const searchInput = document.getElementById('arisan-search');
    const keyword = searchInput ? searchInput.value.toLowerCase() : '';

    let totalArisanBulanan = { jan:0, feb:0, mar:0, apr:0, mei:0, jun:0, jul:0, agu:0, sep:0, okt:0, nov:0, des:0 };

    const filteredMatrix = activeMatrix.filter(m => {
        const w = dataWarga.find(item => item.id === m.wargaId);
        return w && w.nama.toLowerCase().includes(keyword);
    });

    const badgeArisan = document.getElementById('arisan-total-badge');
    if (badgeArisan) badgeArisan.innerText = `${activeMatrix.length} Peserta`;

    if (filteredMatrix.length === 0) {
        tbody.innerHTML = `<tr><td colspan="18" class="text-center py-8 text-slate-400 text-xs">Belum ada peserta arisan terdaftar.</td></tr>`;
        return;
    }

    const canEditArisan = typeof canWritePage === 'function'
        ? canWritePage('arisan')
        : Boolean(currentUser && ['admin', 'ketua', 'bendahara'].includes(currentUser.role));

    filteredMatrix.forEach((userState, index) => {
        const warga = dataWarga.find(item => item.id === userState.wargaId);
        if (!warga) return;

        const nominalWarga = Number(userState.nominal) || 5000;
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100";

        let htmlBulanan = '';
        bulanList.forEach((bln) => {
            const valInput = userState.months ? (userState.months[bln] || '') : '';
            const valClean = valInput.trim();

            if (valClean !== '' && valClean.toLowerCase() !== 'libur') {
                const bulanTujuan = mapAngkaBulan[valClean] || bln;
                totalArisanBulanan[bulanTujuan] += nominalWarga;
            }

            htmlBulanan += `
                <td class="text-center py-2 px-1">
                    <input type="text" 
                           class="month-input" 
                           data-val="${valInput}" 
                           value="${valInput}" 
                           maxlength="5"
                           ${!canEditArisan ? 'disabled bg-slate-100 text-slate-500 cursor-not-allowed' : ''}
                           onkeydown="if(event.key==='Enter'){ event.preventDefault(); this.blur(); }"
                           onchange="updateBulanArisanInput(${warga.id}, '${bln}', this)">
                </td>
            `;
        });

        const sudahGiliran = Boolean(userState.dapatGiliran || userState.tanggalGiliran);
        const tglGiliranDisp = sudahGiliran ? normalizeGiliranDateFormat(userState.tanggalGiliran || getTodayFormattedDDMMYYYY()) : '-';
        const isLockedNonAdmin = isGiliranLockedForNonAdmin(userState);
        const allowEditGiliran = canEditArisan && !isLockedNonAdmin;

        tr.innerHTML = `
            <td class="py-3 px-2 text-center text-slate-500 font-medium">${index + 1}</td>
            <td class="py-3 px-3 font-bold text-slate-900">${warga.nama}</td>
            <td class="py-3 px-2 text-center font-mono font-bold text-amber-700">Rp ${nominalWarga.toLocaleString('id-ID')}</td>
            ${htmlBulanan}
            <td class="py-3 px-2 text-center">
                <input type="checkbox"
                       class="w-4 h-4 accent-emerald-600 rounded ${allowEditGiliran ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'}"
                       ${sudahGiliran ? 'checked' : ''}
                       ${!allowEditGiliran ? 'disabled' : ''}
                       title="${isLockedNonAdmin ? 'Terkunci (hanya Admin yang dapat mengubah)' : (sudahGiliran ? 'Sudah dapat giliran' : 'Centang jika sudah dapat giliran')}"
                       onchange="toggleGiliranArisan(${warga.id}, this.checked)">
            </td>
            <td class="py-3 px-2 text-center">
                ${allowEditGiliran ? `
                    <input type="text"
                           value="${sudahGiliran ? tglGiliranDisp : ''}"
                           placeholder="DD/MM/YYYY"
                           maxlength="10"
                           class="w-24 px-1.5 py-1 text-[11px] text-center font-mono border rounded-lg ${sudahGiliran ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-400'}"
                           onchange="updateTanggalGiliranArisan(${warga.id}, this.value)">
                ` : `
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-mono ${sudahGiliran ? 'bg-emerald-50 border-emerald-200 text-emerald-700 font-semibold' : 'bg-slate-50 border-slate-200 text-slate-400'}" title="${isLockedNonAdmin ? 'Terkunci — hanya Admin yang dapat mengubah' : ''}">
                        ${tglGiliranDisp}${isLockedNonAdmin ? ' <i class="fa-solid fa-lock text-[9px] text-emerald-600"></i>' : ''}
                    </span>
                `}
            </td>
            <td class="py-3 px-2 text-center">
                ${canEditArisan ? `
                <button onclick="deleteArisanPeserta(${warga.id})" title="Keluarkan Peserta" class="w-7 h-7 inline-flex items-center justify-center bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-300 rounded-lg text-xs transition">
                    <i class="fa-solid fa-user-minus"></i>
                </button>
                ` : '<span class="text-slate-300">-</span>'}
            </td>
        `;
        tbody.appendChild(tr);
    });

    bulanList.forEach(bln => {
        const elArisan = document.getElementById(`arisan-${bln}`);
        if (elArisan) elArisan.innerText = 'Rp ' + totalArisanBulanan[bln].toLocaleString('id-ID');
    });

    const totalGiliranCount = activeMatrix.filter(m => Boolean(m.dapatGiliran || m.tanggalGiliran)).length;
    const elGiliranCount = document.getElementById('arisan-giliran-count');
    if (elGiliranCount) elGiliranCount.innerText = `${totalGiliranCount} Orang`;
}

function triggerImportArisanCSV() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) return;
    const input = document.getElementById('import-arisan-file');
    if (input) {
        input.value = '';
        input.click();
    }
}

function importArisanFromCSV(event) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) return;
    const file = event.target.files?.[0];
    if (!file) return;

    const selectedYear = getSelectedArisanYear();
    const activeMatrix = loadArisanMatrixForYear(selectedYear);

    const reader = new FileReader();
    reader.onload = function(e) {
        const rows = typeof parseCSVRows === 'function' ? parseCSVRows(e.target.result) : [];
        const candidateEntries = [];

        rows.forEach(cols => {
            if (!cols || cols.length < 15) return;
            const rawKey = (cols[1] || '').trim().toLowerCase();
            if (!rawKey || rawKey === 'nama warga') return;

            const warga = dataWarga.find(w =>
                String(w.nama || '').trim().toLowerCase() === rawKey ||
                (w.nik && String(w.nik).trim().toLowerCase() === rawKey) ||
                (w.norumah && String(w.norumah).trim().toLowerCase() === rawKey)
            );
            if (!warga) return;

            const nominal = parseInt(String(cols[2] || '5000').replace(/[^\d]/g, ''), 10) || 5000;
            const monthsObj = {};
            bulanList.forEach((bln, idx) => {
                monthsObj[bln] = cols[3 + idx] || '';
            });

            candidateEntries.push({
                wargaId: warga.id,
                nominal,
                months: monthsObj
            });
        });

        if (!candidateEntries.length) {
            if (typeof showToast === 'function') showToast('Tidak ada peserta arisan yang cocok dengan data warga.', 'error');
            return;
        }

        if (typeof confirmImportSummary === 'function' && !confirmImportSummary(
            `Matriks Arisan (${selectedYear})`,
            `Peserta arisan cocok: ${candidateEntries.length} baris.`
        )) {
            return;
        }

        let count = 0;
        candidateEntries.forEach(entry => {
            const existingIdx = activeMatrix.findIndex(m => m.wargaId === entry.wargaId);
            if (existingIdx !== -1) {
                activeMatrix[existingIdx] = entry;
            } else {
                activeMatrix.push(entry);
            }
            count++;
        });

        saveArisanMatrixForYear(selectedYear, activeMatrix);
        renderArisanTable();
        if (typeof populateDropdowns === 'function') populateDropdowns();
        if (typeof renderDashboardStats === 'function') renderDashboardStats();
        if (typeof showToast === 'function') {
            showToast(`Import ${count} peserta arisan tahun ${selectedYear} berhasil!`);
        }
    };
    reader.readAsText(file, 'UTF-8');
}


// ==================== GILIRAN ARISAN & FORMAT TANGGAL (DD/MM/YYYY) ====================
function getTodayFormattedDDMMYYYY() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

function normalizeGiliranDateFormat(val) {
    if (!val) return '';
    const trimmed = String(val).trim();
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
        return trimmed;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
        const [yyyy, mm, dd] = trimmed.split('-');
        return `${dd}/${mm}/${yyyy}`;
    }
    return trimmed;
}

function isArisanAdminUser() {
    return Boolean(typeof currentUser !== 'undefined' && currentUser && currentUser.role === 'admin');
}

function isGiliranLockedForNonAdmin(item) {
    if (!item) return false;
    const hasChecked = Boolean(item.dapatGiliran);
    const hasDate = Boolean(String(item.tanggalGiliran || '').trim());
    return hasChecked && hasDate && !isArisanAdminUser();
}

function toggleGiliranArisan(wargaId, isChecked) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) {
        renderArisanTable();
        return;
    }

    const selectedYear = getSelectedArisanYear();
    const activeMatrix = loadArisanMatrixForYear(selectedYear);
    const item = activeMatrix.find(m => m.wargaId === wargaId);
    if (!item) return;

    if (isGiliranLockedForNonAdmin(item)) {
        if (typeof showToast === 'function') {
            showToast('Status giliran yang sudah dicentang dan bertanggal hanya dapat diubah oleh Admin.', 'error');
        }
        renderArisanTable();
        return;
    }

    item.dapatGiliran = Boolean(isChecked);
    if (item.dapatGiliran) {
        if (!item.tanggalGiliran) {
            item.tanggalGiliran = getTodayFormattedDDMMYYYY();
        } else {
            item.tanggalGiliran = normalizeGiliranDateFormat(item.tanggalGiliran);
        }
        item.giliranSeq = Date.now();
    } else {
        item.tanggalGiliran = '';
        item.giliranSeq = 0;
    }

    saveArisanMatrixForYear(selectedYear, activeMatrix);
    renderArisanTable();
    if (typeof renderDashboardArisanGiliran === 'function') {
        renderDashboardArisanGiliran();
    }
    if (typeof showToast === 'function') {
        if (item.dapatGiliran) {
            showToast(`Giliran arisan ditandai (${item.tanggalGiliran}) untuk tahun ${selectedYear}.`);
        } else {
            showToast(`Tanda giliran arisan dibatalkan untuk tahun ${selectedYear}.`);
        }
    }
}

function updateTanggalGiliranArisan(wargaId, rawVal) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('arisan')) {
        renderArisanTable();
        return;
    }

    const selectedYear = getSelectedArisanYear();
    const activeMatrix = loadArisanMatrixForYear(selectedYear);
    const item = activeMatrix.find(m => m.wargaId === wargaId);
    if (!item) return;

    if (isGiliranLockedForNonAdmin(item)) {
        if (typeof showToast === 'function') {
            showToast('Tanggal giliran yang sudah terisi hanya dapat diubah oleh Admin.', 'error');
        }
        renderArisanTable();
        return;
    }

    const cleaned = String(rawVal || '').trim();
    if (!cleaned) {
        item.tanggalGiliran = '';
        item.dapatGiliran = false;
        saveArisanMatrixForYear(selectedYear, activeMatrix);
        renderArisanTable();
        if (typeof renderDashboardArisanGiliran === 'function') renderDashboardArisanGiliran();
        return;
    }

    const formatted = normalizeGiliranDateFormat(cleaned);
    const match = formatted.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!match) {
        if (typeof showToast === 'function') {
            showToast('Gunakan format tanggal DD/MM/YYYY (contoh: 24/11/2026).', 'error');
        }
        renderArisanTable();
        return;
    }

    const day = parseInt(match[1], 10);
    const month = parseInt(match[2], 10);
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        if (typeof showToast === 'function') {
            showToast('Tanggal atau bulan tidak valid. Gunakan format DD/MM/YYYY.', 'error');
        }
        renderArisanTable();
        return;
    }

    item.tanggalGiliran = formatted;
    item.dapatGiliran = true;
    item.giliranSeq = Date.now();
    saveArisanMatrixForYear(selectedYear, activeMatrix);
    renderArisanTable();
    if (typeof renderDashboardArisanGiliran === 'function') renderDashboardArisanGiliran();
    if (typeof showToast === 'function') {
        showToast(`Tanggal giliran diperbarui menjadi ${formatted}.`);
    }
}
