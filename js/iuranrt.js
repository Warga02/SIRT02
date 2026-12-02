// ==================== PENGELOLA TAHUN & MATRIKS IURAN RT ====================

const NAMA_BULAN_IURAN = {
    jan: 'Januari', feb: 'Februari', mar: 'Maret', apr: 'April',
    mei: 'Mei', jun: 'Juni', jul: 'Juli', agu: 'Agustus',
    sep: 'September', okt: 'Oktober', nov: 'November', des: 'Desember'
};

const INDEX_BULAN_MUTASI = {
    jan: '01', feb: '02', mar: '03', apr: '04',
    mei: '05', jun: '06', jul: '07', agu: '08',
    sep: '09', okt: '10', nov: '11', des: '12'
};

let pendingMatrixChange = null;
let notifMatriksTimer = null;
let _lastMatrixErrorSignature = '';
let _lastMatrixErrorAt = 0;

function getSelectedIuranYear() {
    const select = document.getElementById('iuran-filter-tahun');
    return select ? select.value : '2026';
}

function loadIuranMatrixForYear(tahun) {
    const key = `rt_iuran_matrix_${tahun}`;
    const saved = localStorage.getItem(key);
    if (saved) {
        return JSON.parse(saved);
    }
    const base = JSON.parse(localStorage.getItem('rt_iuran_matrix')) || initialIuranMatrix;
    if (tahun === '2026') return base;
    return base.map(m => ({
        wargaId: m.wargaId,
        jenis: m.jenis || 10,
        jenisHistory: [{ jenis: m.jenis || 10, startMonthIndex: 0 }],
        months: { jan: "", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" }
    }));
}

function saveIuranMatrixForYear(tahun, data) {
    localStorage.setItem(`rt_iuran_matrix_${tahun}`, JSON.stringify(data));
    if (tahun === '2026') {
        localStorage.setItem('rt_iuran_matrix', JSON.stringify(data));
        dataIuranMatrix = data;
    }
    if (typeof pushToSupabase === 'function') pushToSupabase();
}

// ==================== NOTIFIKASI PERUBAHAN MATRIKS & TRANSFER ====================
function ensureNotifMatriksContainer() {
    let container = document.getElementById('notif-matriks-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notif-matriks-container';
        container.className = 'fixed top-5 right-5 z-[999999] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0';
        document.body.appendChild(container);
    }
    return container;
}

function tutupNotifMatriks() {
    if (notifMatriksTimer) {
        clearTimeout(notifMatriksTimer);
        notifMatriksTimer = null;
    }
    const container = document.getElementById('notif-matriks-container');
    if (container) {
        container.innerHTML = '';
    }
}

function tampilkanNotifMatriks(opts = {}) {
    const container = ensureNotifMatriksContainer();
    tutupNotifMatriks();

    const type = opts.type || 'success';
    const labelBulan = opts.bulanKey
        ? (NAMA_BULAN_IURAN[opts.bulanKey] || String(opts.bulanKey).toUpperCase())
        : '';
    const periode = [labelBulan, opts.year].filter(Boolean).join(' ');

    const beforeStr = (opts.beforeVal !== undefined && opts.beforeVal !== '')
        ? opts.beforeVal
        : '(Kosong)';
    const afterStr = (opts.afterVal !== undefined && opts.afterVal !== '')
        ? opts.afterVal
        : '(Kosong)';

    const styles = {
        success: {
            box: 'bg-white border-emerald-200 text-slate-800',
            badge: 'bg-emerald-100 text-emerald-700',
            icon: 'fa-circle-check text-emerald-600',
            title: 'Perubahan Bulan Tersimpan'
        },
        info: {
            box: 'bg-white border-sky-200 text-slate-800',
            badge: 'bg-sky-100 text-sky-700',
            icon: 'fa-circle-info text-sky-600',
            title: 'Info Perubahan'
        },
        warning: {
            box: 'bg-white border-amber-200 text-slate-800',
            badge: 'bg-amber-100 text-amber-700',
            icon: 'fa-triangle-exclamation text-amber-600',
            title: 'Perubahan Dibatalkan'
        },
        error: {
            box: 'bg-white border-rose-200 text-slate-800',
            badge: 'bg-rose-100 text-rose-700',
            icon: 'fa-circle-exclamation text-rose-600',
            title: 'Input Tidak Valid'
        }
    };

    const theme = styles[type] || styles.success;

    const bodyHtml = opts.customMessage
        ? `<p class="text-[11px] text-slate-600 leading-relaxed">${opts.customMessage}</p>`
        : `
            <p class="text-[11px] text-slate-600 leading-snug">
                Warga: <strong class="text-slate-800">${opts.namaWarga || '-'}</strong>
                ${periode ? `• <span class="font-semibold text-slate-700">${periode}</span>` : ''}
            </p>
            <div class="mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-mono">
                <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 line-through">${beforeStr}</span>
                <i class="fa-solid fa-arrow-right text-[10px] text-slate-400"></i>
                <span class="px-1.5 py-0.5 rounded font-bold ${theme.badge}">${afterStr}</span>
            </div>
        `;

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto rounded-2xl border shadow-xl p-3.5 flex items-start gap-3 transition-all duration-200 ${theme.box}`;
    toast.innerHTML = `
        <div class="mt-0.5 text-base shrink-0">
            <i class="fa-solid ${theme.icon}"></i>
        </div>
        <div class="flex-1 min-w-0">
            <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-slate-900">${opts.title || theme.title}</span>
                <button type="button" data-close-notif-matriks="true" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <i class="fa-solid fa-xmark text-xs"></i>
                </button>
            </div>
            <div class="mt-0.5">${bodyHtml}</div>
        </div>
    `;

    const closeBtn = toast.querySelector('[data-close-notif-matriks="true"]');
    if (closeBtn) {
        closeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            tutupNotifMatriks();
        });
    }

    container.appendChild(toast);

    const duration = typeof opts.duration === 'number' ? opts.duration : 4000;
    notifMatriksTimer = setTimeout(() => {
        tutupNotifMatriks();
    }, duration);
}

// ==================== POP-UP KONFIRMASI PERUBAHAN TERPUSAT ====================
function forceClosePopupKonfirmasi() {
    const popupIds = ['modal-kaleng-confirm', 'modal-matrix-bulan-confirm', 'modal-konfirmasi-perubahan', 'kaleng-confirm-modal', 'popup-kaleng-sosial'];
    popupIds.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.classList.add('hidden');
            el.classList.remove('flex');
            el.style.setProperty('display', 'none', 'important');
            el.remove();
        }
    });
    document.querySelectorAll('[data-popup-konfirmasi="true"], [data-kaleng-popup="true"]').forEach(el => {
        el.classList.add('hidden');
        el.style.setProperty('display', 'none', 'important');
        el.remove();
    });
}

function bukaPopupKonfirmasi(options = {}) {
    forceClosePopupKonfirmasi();

    const popupId = options.popupId || 'modal-konfirmasi-perubahan';
    const isSky = options.accent === 'sky';
    const headerClass = isSky ? 'bg-sky-50 text-sky-900' : 'bg-amber-50 text-amber-900';
    const iconClass = isSky ? 'text-sky-600' : 'text-amber-600';
    const afterClass = isSky ? 'text-sky-700' : 'text-amber-700';
    const saveBtnClass = isSky
        ? 'bg-sky-600 hover:bg-sky-700 text-white'
        : 'bg-amber-600 hover:bg-amber-700 text-white';

    const labelBulan = options.bulanKey
        ? (NAMA_BULAN_IURAN[options.bulanKey] || String(options.bulanKey).toUpperCase())
        : '';
    const periodeText = [labelBulan, options.year].filter(Boolean).join(' ');
    const judulText = options.judul || 'Konfirmasi Perubahan';
    const keteranganText = options.keterangan || (
        periodeText
            ? `Periksa kembali rincian perubahan untuk <strong>${periodeText}</strong> sebelum disimpan:`
            : 'Periksa kembali rincian perubahan sebelum disimpan:'
    );

    const modal = document.createElement('div');
    modal.id = popupId;
    modal.setAttribute('data-popup-konfirmasi', 'true');
    modal.className = 'fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[999999] flex items-center justify-center p-4';
    modal.style.setProperty('display', 'flex', 'important');

    modal.innerHTML = `
        <div class="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100">
            <div class="p-4 border-b border-slate-100 flex justify-between items-center ${headerClass}">
                <h3 class="font-bold text-sm flex items-center gap-2">
                    <i class="fa-solid fa-circle-question ${iconClass} text-base"></i>
                    <span>${judulText}</span>
                </h3>
                <button type="button" data-konfirmasi-aksi="close" class="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <i class="fa-solid fa-xmark text-lg"></i>
                </button>
            </div>

            <div class="p-5 space-y-4 text-xs">
                <p class="font-bold text-slate-800 text-sm">Anda yakin dengan perubahan?</p>
                <p class="text-slate-500">${keteranganText}</p>

                <div class="bg-slate-50 rounded-xl border border-slate-200 p-3.5 space-y-2">
                    <div class="flex justify-between items-center">
                        <span class="text-slate-500 font-semibold">Sebelum Edit</span>
                        <span class="font-mono font-bold text-slate-700">${options.beforeText ?? 'Rp 0'}</span>
                    </div>
                    <div class="flex justify-between items-center border-t border-slate-200 pt-2">
                        <span class="text-slate-500 font-semibold">Sesudah Edit</span>
                        <span class="font-mono font-extrabold ${afterClass} text-sm">${options.afterText ?? 'Rp 0'}</span>
                    </div>
                </div>

                <div class="pt-2 flex justify-end gap-2 border-t border-slate-100">
                    <button type="button" data-konfirmasi-aksi="cancel" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl transition cursor-pointer">
                        Batal
                    </button>
                    <button type="button" data-konfirmasi-aksi="save" class="px-4 py-2 ${saveBtnClass} font-bold rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer">
                        <i class="fa-solid fa-floppy-disk"></i>
                        <span>Simpan</span>
                    </button>
                </div>
            </div>
        </div>
    `;

    const handleSave = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        }
        forceClosePopupKonfirmasi();
        if (typeof options.onConfirm === 'function') {
            options.onConfirm();
        }
    };

    const handleCancel = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
            if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
        }
        forceClosePopupKonfirmasi();
        if (typeof options.onCancel === 'function') {
            options.onCancel();
        }
    };

    const btnSave = modal.querySelector('[data-konfirmasi-aksi="save"]');
    const btnCancel = modal.querySelector('[data-konfirmasi-aksi="cancel"]');
    const btnClose = modal.querySelector('[data-konfirmasi-aksi="close"]');

    if (btnSave) {
        btnSave.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); }, { capture: true });
        btnSave.addEventListener('click', handleSave, { capture: true });
    }
    if (btnCancel) {
        btnCancel.addEventListener('click', handleCancel, { capture: true });
    }
    if (btnClose) {
        btnClose.addEventListener('click', handleCancel, { capture: true });
    }

    document.body.appendChild(modal);
}

// ==================== KALENG SOSIAL BULANAN (FINAL FIX) ====================
const kalengEditingState = {};
const kalengLockedState = {};
const kalengChangeLog = {};
let pendingKalengChange = null;

function loadKalengSosialForYear(tahun) {
    const key = `rt_kaleng_sosial_${tahun}`;
    const saved = localStorage.getItem(key);
    if (saved) {
        return JSON.parse(saved);
    }
    return { jan: 0, feb: 0, mar: 0, apr: 0, mei: 0, jun: 0, jul: 0, agu: 0, sep: 0, okt: 0, nov: 0, des: 0 };
}

function saveKalengSosialForYear(tahun, data) {
    localStorage.setItem(`rt_kaleng_sosial_${tahun}`, JSON.stringify(data));
}

function ensureKalengSosialRowExists() {
    const tbody = document.getElementById('iuran-table-body');
    if (!tbody) return;

    const table = tbody.closest('table');
    if (!table) return;

    let tfoot = table.querySelector('tfoot');
    if (!tfoot) {
        tfoot = document.createElement('tfoot');
        tfoot.className = 'font-bold text-xs';
        table.appendChild(tfoot);
    }

    let existingRow = document.getElementById('row-kaleng-sosial');
    if (!existingRow) {
        existingRow = Array.from(tfoot.querySelectorAll('tr')).find(tr =>
            tr.textContent.toLowerCase().includes('kaleng sosial')
        );
    }

    if (existingRow) {
        existingRow.id = 'row-kaleng-sosial';
        const bulanCells = existingRow.querySelectorAll('td[id^="kaleng-"]');
        if (bulanCells.length < bulanList.length) {
            let colsHtml = `<td colspan="3" class="py-2.5 px-2 text-center font-bold">Kaleng Sosial (Bulanan)</td>`;
            bulanList.forEach(bln => {
                colsHtml += `<td id="kaleng-${bln}" class="py-2 px-0.5 text-center">Rp 0</td>`;
            });
            colsHtml += `<td></td>`;
            existingRow.innerHTML = colsHtml;
        }
        return;
    }

    const tr = document.createElement('tr');
    tr.id = 'row-kaleng-sosial';
    tr.className = 'bg-amber-50/70 text-amber-900 border-t border-amber-200';

    let colsHtml = `<td colspan="3" class="py-2.5 px-2 text-center font-bold">Kaleng Sosial (Bulanan)</td>`;
    bulanList.forEach(bln => {
        colsHtml += `<td id="kaleng-${bln}" class="py-2 px-0.5 text-center">Rp 0</td>`;
    });
    colsHtml += `<td></td>`;

    tr.innerHTML = colsHtml;
    tfoot.appendChild(tr);
}

function destroyKalengConfirmModal() {
    forceClosePopupKonfirmasi();
}

function closeKalengConfirmModal() {
    const data = pendingKalengChange;
    pendingKalengChange = null;
    forceClosePopupKonfirmasi();

    if (data) {
        delete kalengEditingState[`${data.year}_${data.bulanKey}`];
        if (data.inputEl) {
            data.inputEl.value = data.beforeVal;
        }
    }
    renderKalengSosialRow();
}

function autoCloseKalengPopup() {
    forceClosePopupKonfirmasi();
}

function confirmSaveKalengSosial() {
    const changeData = pendingKalengChange ? { ...pendingKalengChange } : null;
    pendingKalengChange = null;

    forceClosePopupKonfirmasi();

    if (changeData) {
        const { bulanKey, year, beforeVal, afterVal } = changeData;
        const kalengData = loadKalengSosialForYear(year);
        const editKey = `${year}_${bulanKey}`;

        kalengData[bulanKey] = Number(afterVal) || 0;
        saveKalengSosialForYear(year, kalengData);

        delete kalengEditingState[editKey];
        kalengLockedState[editKey] = true;

        if (beforeVal !== afterVal) {
            kalengChangeLog[editKey] = { before: beforeVal, after: afterVal };
        }

        if (typeof showToast === 'function') {
            showToast(
                `Kaleng Sosial ${bulanKey.toUpperCase()} (${year}) dikunci • Sebelum: Rp ${Number(beforeVal).toLocaleString('id-ID')} → Sesudah: Rp ${Number(afterVal).toLocaleString('id-ID')}`
            );
        }
    }

    renderKalengSosialRow();
    forceClosePopupKonfirmasi();
}

function openKalengConfirmModal(bulanKey, year, beforeVal, afterVal, inputEl) {
    const editKey = `${year}_${bulanKey}`;
    pendingKalengChange = {
        bulanKey: bulanKey,
        year: String(year),
        beforeVal: Number(beforeVal) || 0,
        afterVal: Number(afterVal) || 0,
        inputEl: inputEl || null
    };

    bukaPopupKonfirmasi({
        popupId: 'modal-kaleng-confirm',
        judul: 'Konfirmasi Perubahan Kaleng Sosial',
        bulanKey,
        year: String(year),
        accent: 'amber',
        beforeText: `Rp ${Number(beforeVal).toLocaleString('id-ID')}`,
        afterText: `Rp ${Number(afterVal).toLocaleString('id-ID')}`,
        onCancel: () => {
            pendingKalengChange = null;
            delete kalengEditingState[editKey];
            if (inputEl) inputEl.value = beforeVal;
            renderKalengSosialRow();
        },
        onConfirm: () => {
            pendingKalengChange = null;
            const kalengData = loadKalengSosialForYear(year);
            kalengData[bulanKey] = Number(afterVal) || 0;
            saveKalengSosialForYear(year, kalengData);

            delete kalengEditingState[editKey];
            kalengLockedState[editKey] = true;

            if (Number(beforeVal) !== Number(afterVal)) {
                kalengChangeLog[editKey] = { before: Number(beforeVal), after: Number(afterVal) };
            }

            renderKalengSosialRow();

            if (typeof showToast === 'function') {
                showToast(
                    `Kaleng Sosial ${bulanKey.toUpperCase()} (${year}) dikunci • Sebelum: Rp ${Number(beforeVal).toLocaleString('id-ID')} → Sesudah: Rp ${Number(afterVal).toLocaleString('id-ID')}`
                );
            }
        }
    });
}

function openEditKalengSosial(bulanKey) {
    const canEdit = typeof canWritePage === 'function'
        ? canWritePage('iuran')
        : Boolean(currentUser && ['admin', 'ketua', 'bendahara'].includes(currentUser.role));
    if (!canEdit) return;

    const selectedYear = getSelectedIuranYear();
    const editKey = `${selectedYear}_${bulanKey}`;

    kalengLockedState[editKey] = false;
    kalengEditingState[editKey] = true;

    renderKalengSosialRow();

    const inp = document.getElementById(`kaleng-input-${bulanKey}`);
    if (inp) {
        inp.focus();
        inp.select();
    }
}

function handleKalengInputKeydown(event, bulanKey, inputEl) {
    if (event.key === 'Enter') {
        event.preventDefault();
        updateKalengSosialBulan(bulanKey, inputEl);
    } else if (event.key === 'Escape') {
        event.preventDefault();
        const selectedYear = getSelectedIuranYear();
        const kalengData = loadKalengSosialForYear(selectedYear);
        const origVal = inputEl.dataset.prevNominal !== undefined
            ? Number(inputEl.dataset.prevNominal) || 0
            : Number(kalengData[bulanKey]) || 0;
        inputEl.value = origVal;
        delete kalengEditingState[`${selectedYear}_${bulanKey}`];
        renderKalengSosialRow();
    }
}

function updateKalengSosialBulan(bulanKey, inputEl) {
    if (!inputEl) return;
    if (document.querySelector('[data-popup-konfirmasi="true"]')) return;

    const selectedYear = getSelectedIuranYear();
    const kalengData = loadKalengSosialForYear(selectedYear);

    const beforeVal = inputEl.dataset.prevNominal !== undefined
        ? Number(inputEl.dataset.prevNominal) || 0
        : Number(kalengData[bulanKey]) || 0;

    const parsed = parseInt(inputEl.value, 10);
    const afterVal = isNaN(parsed) || parsed < 0 ? 0 : parsed;

    if (beforeVal === afterVal) {
        delete kalengEditingState[`${selectedYear}_${bulanKey}`];
        kalengLockedState[`${selectedYear}_${bulanKey}`] = true;
        renderKalengSosialRow();
        return;
    }

    openKalengConfirmModal(bulanKey, selectedYear, beforeVal, afterVal, inputEl);
}

function renderKalengSosialRow() {
    ensureKalengSosialRowExists();

    const selectedYear = getSelectedIuranYear();
    const kalengData = loadKalengSosialForYear(selectedYear);

    const canEdit = typeof canWritePage === 'function'
        ? canWritePage('iuran')
        : Boolean(currentUser && ['admin', 'ketua', 'bendahara'].includes(currentUser.role));

    bulanList.forEach(bln => {
        const cell = document.getElementById(`kaleng-${bln}`);
        if (!cell) return;

        const nominal = Number(kalengData[bln]) || 0;
        const editKey = `${selectedYear}_${bln}`;
        const isLocked = Boolean(kalengLockedState[editKey]);
        const isEditing = canEdit && !isLocked && (Boolean(kalengEditingState[editKey]) || nominal === 0);
        const lastChange = kalengChangeLog[editKey];

        if (isEditing) {
            cell.classList.remove('cursor-pointer', 'hover:bg-amber-100/80');
            cell.onclick = null;
            cell.innerHTML = `
                <input type="number"
                    id="kaleng-input-${bln}"
                    min="0"
                    step="500"
                    value="${nominal}"
                    data-prev-nominal="${nominal}"
                    onkeydown="handleKalengInputKeydown(event, '${bln}', this)"
                    onchange="updateKalengSosialBulan('${bln}', this)"
                    class="w-full max-w-[64px] px-1 py-0.5 text-center text-[11px] font-bold bg-white border border-amber-300 rounded-md text-amber-900 focus:outline-none focus:ring-2 focus:ring-amber-500">
            `;
        } else {
            const changeHint = lastChange
                ? `<span class="block text-[9px] font-semibold text-amber-700/80 leading-tight">Sebelum: Rp ${Number(lastChange.before).toLocaleString('id-ID')}</span>`
                : '';

            cell.innerHTML = `
                <span class="inline-block font-bold text-amber-900 whitespace-nowrap">Rp ${nominal.toLocaleString('id-ID')}</span>
                ${changeHint}
            `;

            if (canEdit) {
                cell.classList.add('cursor-pointer', 'hover:bg-amber-100/80', 'transition');
                cell.title = lastChange
                    ? `Terkunci • Sebelum: Rp ${Number(lastChange.before).toLocaleString('id-ID')} → Sesudah: Rp ${Number(lastChange.after).toLocaleString('id-ID')} (Klik untuk ubah)`
                    : 'Terkunci — klik untuk mengubah nominal Kaleng Sosial';
                cell.onclick = () => openEditKalengSosial(bln);
            } else {
                cell.classList.remove('cursor-pointer', 'hover:bg-amber-100/80');
                cell.onclick = null;
            }
        }
    });
}

// ==================== LOGIKA KATEGORI & BULAN IURAN ====================
function getJenisUntukBulan(userState, monthIndex) {
    if (!userState.jenisHistory || userState.jenisHistory.length === 0) {
        return userState.jenis || 10;
    }

    const sortedHistory = [...userState.jenisHistory].sort((a, b) => a.startMonthIndex - b.startMonthIndex);

    let effectiveJenis = userState.jenis || 10;
    for (let i = 0; i < sortedHistory.length; i++) {
        if (monthIndex >= sortedHistory[i].startMonthIndex) {
            effectiveJenis = sortedHistory[i].jenis;
        } else {
            break;
        }
    }
    return effectiveJenis;
}

// ==================== RENDER TABEL MATRIKS IURAN RT ====================
function renderIuranTable() {
    const tbody = document.getElementById('iuran-table-body');
    if (!tbody) return;
    tbody.innerHTML = '';

    const selectedYear = getSelectedIuranYear();
    const activeMatrix = loadIuranMatrixForYear(selectedYear);

    const searchInput = document.getElementById('iuran-search');
    const keyword = searchInput ? searchInput.value.toLowerCase() : '';

    let total17an = { jan: 0, feb: 0, mar: 0, apr: 0, mei: 0, jun: 0, jul: 0, agu: 0, sep: 0, okt: 0, nov: 0, des: 0 };
    let totalSosial = { jan: 0, feb: 0, mar: 0, apr: 0, mei: 0, jun: 0, jul: 0, agu: 0, sep: 0, okt: 0, nov: 0, des: 0 };

    const filteredMatrix = activeMatrix.filter(m => {
        const w = dataWarga.find(item => item.id === m.wargaId);
        return w && w.nama.toLowerCase().includes(keyword);
    });

    updateIuranTableScrollState(filteredMatrix.length);

    if (filteredMatrix.length === 0) {
        tbody.innerHTML = `<tr><td colspan="16" class="text-center py-8 text-slate-400 text-xs">Tidak ada data warga / iuran yang sesuai.</td></tr>`;
        bulanList.forEach(bln => {
            const el17 = document.getElementById(`17-${bln}`);
            const elSosial = document.getElementById(`sosial-${bln}`);
            if (el17) el17.innerText = 'Rp 0';
            if (elSosial) elSosial.innerText = 'Rp 0';
        });
        renderKalengSosialRow();
        return;
    }

    const canEditIuran = typeof canWritePage === 'function'
        ? canWritePage('iuran')
        : Boolean(currentUser && ['admin', 'ketua', 'bendahara'].includes(currentUser.role));

    filteredMatrix.forEach((userState, index) => {
        const warga = dataWarga.find(item => item.id === userState.wargaId);
        if (!warga) return;

        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50 transition border-b border-slate-100";

        let htmlBulanan = '';
        bulanList.forEach((bln, blnIndex) => {
            const valInput = userState.months ? (userState.months[bln] || '') : '';
            const valClean = valInput.trim();

            if (valClean !== '' && valClean.toLowerCase() !== 'libur') {
                const bulanTujuan = mapAngkaBulan[valClean] || bln;
                const jenisBerlaku = getJenisUntukBulan(userState, blnIndex);

                if (jenisBerlaku == 10) {
                    total17an[bulanTujuan] += 5000;
                    totalSosial[bulanTujuan] += 5000;
                } else if (jenisBerlaku == 60) {
                    total17an[bulanTujuan] += 30000;
                    totalSosial[bulanTujuan] += 30000;
                } else if (jenisBerlaku == 5) {
                    total17an[bulanTujuan] += 0;
                    totalSosial[bulanTujuan] += 5000;
                }
            }

            htmlBulanan += `
                <td class="text-center py-2 px-1">
                    <input type="text" 
                        class="month-input" 
                        data-val="${valInput}" 
                        value="${valInput}" 
                        maxlength="5"
                        ${!canEditIuran ? 'disabled bg-slate-100 text-slate-500 cursor-not-allowed' : ''}
                        onkeydown="if(event.key==='Enter'){ event.preventDefault(); this.blur(); }"
                        onchange="updateBulanWargaInput(${warga.id}, '${bln}', this)">
                </td>
            `;
        });

        tr.innerHTML = `
            <td class="py-3 px-2 text-center text-slate-500 font-medium">${index + 1}</td>
            <td class="py-3 px-3 font-bold text-slate-900">${warga.nama}</td>
            <td class="py-3 px-2 text-center">
                <span class="px-2 py-0.5 text-[11px] font-bold bg-slate-100 border border-slate-300 text-slate-700 rounded-md" title="Jenis Terakhir: ${userState.jenis}">${userState.jenis}</span>
            </td>
            ${htmlBulanan}
            <td class="py-3 px-2 text-center whitespace-nowrap">
                ${(canEditIuran || (typeof currentUser !== 'undefined' && currentUser && String(currentUser.role || '').toLowerCase() === 'admin')) ? `
                <div class="inline-flex items-center justify-center gap-1 whitespace-nowrap">
                    ${canEditIuran ? `
                    <button type="button" onclick="openModalEditIuran(${warga.id})" title="Edit Kategori Iuran" class="w-7 h-7 shrink-0 inline-flex items-center justify-center bg-amber-50 hover:bg-amber-100 text-amber-600 border border-amber-300 rounded-lg text-xs transition">
                        <i class="fa-solid fa-pen-to-square"></i>
                    </button>
                    ` : ''}
                    ${(typeof currentUser !== 'undefined' && currentUser && String(currentUser.role || '').toLowerCase() === 'admin') ? `
                    <button type="button" onclick="hapusPesertaIuran(${warga.id})" title="Hapus Peserta Iuran (Admin)" aria-label="Hapus Peserta Iuran" class="h-7 px-2 shrink-0 inline-flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-300 rounded-lg text-[11px] font-semibold transition">
                        <i class="fa-solid fa-trash"></i>
                        <span>Hapus</span>
                    </button>
                    ` : ''}
                </div>
                ` : '<span class="text-slate-300">-</span>'}
            </td>
        `;
        tbody.appendChild(tr);
    });

    bulanList.forEach(bln => {
        const el17 = document.getElementById(`17-${bln}`);
        const elSosial = document.getElementById(`sosial-${bln}`);
        if (el17) el17.innerText = 'Rp ' + total17an[bln].toLocaleString('id-ID');
        if (elSosial) elSosial.innerText = 'Rp ' + totalSosial[bln].toLocaleString('id-ID');
    });

    renderKalengSosialRow();
}

function updateIuranTableScrollState(rowCount) {
    const wrapper = document.getElementById('iuran-table-scroll-wrapper');
    if (!wrapper) return;

    wrapper.classList.remove('overflow-x-auto', 'overflow-x-hidden', 'overflow-y-auto', 'overflow-y-visible', 'max-h-[560px]');
    wrapper.classList.add('overflow-x-auto', 'w-full');

    if (rowCount > 10) {
        wrapper.classList.add('overflow-y-auto', 'max-h-[560px]');
    } else {
        wrapper.classList.add('overflow-y-visible');
    }
}

function showMatrixInvalidFormatNotice(namaWarga, bulanKey, year) {
    const sig = `${year}_${bulanKey}_${namaWarga}`;
    const now = Date.now();
    if (_lastMatrixErrorSignature === sig && (now - _lastMatrixErrorAt) < 1200) {
        return;
    }
    _lastMatrixErrorSignature = sig;
    _lastMatrixErrorAt = now;

    tampilkanNotifMatriks({
        type: 'error',
        namaWarga,
        bulanKey,
        year,
        customMessage: 'Format input tidak valid! Gunakan angka <strong>01–12</strong> atau ketik <strong>libur</strong>.'
    });
}

function openMatrixBulanConfirmModal(payload) {
    pendingMatrixChange = payload;

    bukaPopupKonfirmasi({
        popupId: 'modal-matrix-bulan-confirm',
        judul: 'Konfirmasi Perubahan Iuran Bulanan',
        keterangan: `Periksa kembali pengisian kolom <strong>${(NAMA_BULAN_IURAN[payload.bulanKey] || payload.bulanKey.toUpperCase())} ${payload.year}</strong> untuk warga <strong>${payload.namaWarga}</strong>:`,
        accent: 'sky',
        beforeText: payload.beforeDisplay,
        afterText: payload.afterDisplay,
        onCancel: () => {
            pendingMatrixChange = null;
            if (payload.inputElement) {
                payload.inputElement.value = payload.beforeFormatted;
                payload.inputElement.setAttribute('data-val', payload.beforeFormatted);
            }
            tampilkanNotifMatriks({
                type: 'warning',
                title: 'Perubahan Bulan Dibatalkan',
                namaWarga: payload.namaWarga,
                bulanKey: payload.bulanKey,
                year: payload.year,
                customMessage: `Perubahan bulan <strong>${payload.bulanKey.toUpperCase()}</strong> untuk <strong>${payload.namaWarga}</strong> dibatalkan (tetap <strong>${payload.beforeDisplay}</strong>).`
            });
        },
        onConfirm: () => {
            pendingMatrixChange = null;
            const activeMatrix = loadIuranMatrixForYear(payload.year);
            const item = activeMatrix.find(m => m.wargaId === payload.wargaId);
            if (!item) return;

            if (!item.months) item.months = {};
            item.months[payload.bulanKey] = payload.afterFormatted;
            saveIuranMatrixForYear(payload.year, activeMatrix);

            renderIuranTable();
            if (typeof renderDashboardIuranPreview === 'function') {
                renderDashboardIuranPreview();
            }

            tampilkanNotifMatriks({
                type: 'success',
                namaWarga: payload.namaWarga,
                bulanKey: payload.bulanKey,
                year: payload.year,
                beforeVal: payload.beforeDisplay,
                afterVal: payload.afterDisplay
            });
        }
    });
}

function updateBulanWargaInput(wargaId, bulanKey, inputElement) {
    if (!inputElement) return;
    if (typeof guardWritePermission === 'function' && !guardWritePermission('iuran')) return;
    if (document.querySelector('[data-popup-konfirmasi="true"]')) return;

    const rawVal = String(inputElement.value || '').trim();
    const regexValidasi = /^$|^(0?[1-9]|1[0-2])$|^libur$/i;

    const selectedYear = getSelectedIuranYear();
    const activeMatrix = loadIuranMatrixForYear(selectedYear);
    const item = activeMatrix.find(m => m.wargaId === wargaId);
    const warga = typeof dataWarga !== 'undefined' ? dataWarga.find(w => w.id === wargaId) : null;
    const namaWarga = warga ? warga.nama : `Warga ID ${wargaId}`;

    const currentFormatted = (item && item.months) ? String(item.months[bulanKey] || '') : '';

    if (!regexValidasi.test(rawVal)) {
        inputElement.value = currentFormatted;
        showMatrixInvalidFormatNotice(namaWarga, bulanKey, selectedYear);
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

    openMatrixBulanConfirmModal({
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

// ==================== TRANSFER REKAP BULANAN KE CATAT MUTASI KAS MANUAL ====================
function parseNominalMutasi(val) {
    if (typeof val === 'number') return isNaN(val) ? 0 : val;
    if (!val) return 0;
    const digits = String(val).replace(/[^\d-]/g, '');
    const num = parseInt(digits, 10);
    return isNaN(num) ? 0 : num;
}

function getNominalRekapBulan(bulanKey, tahun) {
    const el17 = document.getElementById(`17-${bulanKey}`);
    const elSosial = document.getElementById(`sosial-${bulanKey}`);
    const elKaleng = document.getElementById(`kaleng-${bulanKey}`);

    let n17 = el17 ? parseNominalMutasi(el17.textContent) : 0;
    let nSosial = elSosial ? parseNominalMutasi(elSosial.textContent) : 0;
    let nKaleng = 0;

    const kalengStore = loadKalengSosialForYear(tahun);
    if (kalengStore && kalengStore[bulanKey] !== undefined) {
        nKaleng = Number(kalengStore[bulanKey]) || 0;
    } else if (elKaleng) {
        const inp = elKaleng.querySelector('input');
        nKaleng = inp ? parseNominalMutasi(inp.value) : parseNominalMutasi(elKaleng.textContent);
    }

    if ((!el17 || !elSosial) && typeof loadIuranMatrixForYear === 'function') {
        n17 = 0;
        nSosial = 0;
        const matrix = loadIuranMatrixForYear(tahun) || [];
        matrix.forEach(userState => {
            bulanList.forEach((bln, blnIndex) => {
                const valInput = userState.months ? (userState.months[bln] || '') : '';
                const valClean = String(valInput).trim();
                if (valClean !== '' && valClean.toLowerCase() !== 'libur') {
                    const bulanTujuan = (typeof mapAngkaBulan !== 'undefined' && mapAngkaBulan[valClean]) ? mapAngkaBulan[valClean] : bln;
                    if (bulanTujuan === bulanKey) {
                        const jenisBerlaku = getJenisUntukBulan(userState, blnIndex);
                        if (jenisBerlaku == 10) {
                            n17 += 5000;
                            nSosial += 5000;
                        } else if (jenisBerlaku == 60) {
                            n17 += 30000;
                            nSosial += 30000;
                        } else if (jenisBerlaku == 5) {
                            nSosial += 5000;
                        }
                    }
                }
            });
        });
    }

    return {
        iuran17an: n17,
        kalengSosial: nKaleng,
        kasSosial: nSosial
    };
}

function isiNominalPosMutasi(posKey, nominal) {
    const inputByPos = document.querySelector(`#form-mutasi input[data-pos="${posKey}"]`);
    if (inputByPos) {
        const numVal = Number(nominal || 0);
        inputByPos.value = numVal > 0 ? numVal : '';
        inputByPos.dispatchEvent(new Event('input', { bubbles: true }));
        inputByPos.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }
    return false;
}

function isiFieldMetadataMutasi(bulanKey, tahun, jenisLabel) {
    const namaBulan = NAMA_BULAN_IURAN[bulanKey] || bulanKey.toUpperCase();
    const mm = INDEX_BULAN_MUTASI[bulanKey];

    const dateInput = document.getElementById('tx-tanggal') || document.querySelector('#form-mutasi input[type="date"]');
    if (dateInput && mm && /^\d{4}$/.test(String(tahun))) {
        dateInput.value = `${tahun}-${mm}-01`;
        dateInput.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const penerimaInput = document.getElementById('tx-penerima');
    if (penerimaInput && !penerimaInput.value.trim()) {
        penerimaInput.value = 'Rekap Iuran & Kaleng Sosial RT';
        penerimaInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    const uraianInput = document.getElementById('tx-keterangan');
    if (uraianInput) {
        uraianInput.value = `Transfer ${jenisLabel} - ${namaBulan} ${tahun}`;
        uraianInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
}

function transferRekapKeMutasiKas(bulanPilihan, jenisPilihan) {
    const bulanKey = (
        bulanPilihan ||
        document.getElementById('mutasi-transfer-bulan')?.value ||
        'jan'
    ).toLowerCase();

    const jenisKey = (
        jenisPilihan ||
        document.getElementById('mutasi-transfer-jenis')?.value ||
        'semua'
    ).toLowerCase();

    const tahun = getSelectedIuranYear();
    const rekap = getNominalRekapBulan(bulanKey, tahun);

    let nilai17an = 0;
    let nilaiKaleng = 0;
    let nilaiKasSosial = 0;
    let labelTransaksi = 'Semua Pos Masuk';

    if (jenisKey === 'semua') {
        nilai17an = rekap.iuran17an;
        nilaiKaleng = rekap.kalengSosial;
        nilaiKasSosial = rekap.kasSosial;
        labelTransaksi = 'Iuran 17an, Kaleng Sosial & Kas Sosial';
    } else if (jenisKey === '17an') {
        nilai17an = rekap.iuran17an;
        labelTransaksi = 'Iuran 17an - Masuk (+)';
    } else if (jenisKey === 'kaleng') {
        nilaiKaleng = rekap.kalengSosial;
        labelTransaksi = 'Kaleng Sosial - Masuk (+)';
    } else if (jenisKey === 'sosial') {
        nilaiKasSosial = rekap.kasSosial;
        labelTransaksi = 'Kas Sosial - Masuk (+)';
    }

    isiNominalPosMutasi('iuran_17an_masuk', nilai17an);
    isiNominalPosMutasi('kaleng_sosial_masuk', nilaiKaleng);
    isiNominalPosMutasi('kas_sosial_masuk', nilaiKasSosial);

    isiFieldMetadataMutasi(bulanKey, tahun, labelTransaksi);

    window._draftMutasiDariMatriks = {
        tahun,
        bulan: bulanKey,
        jenis: jenisKey,
        iuran17anMasuk: nilai17an,
        kalengSosialMasuk: nilaiKaleng,
        kasSosialMasuk: nilaiKasSosial
    };

    const namaBulan = NAMA_BULAN_IURAN[bulanKey] || bulanKey.toUpperCase();

    tampilkanNotifMatriks({
        type: 'info',
        title: 'Ditransfer ke Mutasi Kas',
        bulanKey,
        year: tahun,
        customMessage: `<strong>${labelTransaksi}</strong> bulan <strong>${namaBulan} ${tahun}</strong> siap diposting (17an: <strong>Rp ${nilai17an.toLocaleString('id-ID')}</strong>, Kaleng: <strong>Rp ${nilaiKaleng.toLocaleString('id-ID')}</strong>, Kas Sosial: <strong>Rp ${nilaiKasSosial.toLocaleString('id-ID')}</strong>).`
    });
}

// ==================== PRATINJAU DASHBOARD IURAN ====================
function renderDashboardIuranPreview() {
    const tbody = document.getElementById('dashboard-iuran-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';

    const selectedYear = getSelectedIuranYear();
    const activeMatrix = loadIuranMatrixForYear(selectedYear);

    if (!activeMatrix || activeMatrix.length === 0) {
        tbody.innerHTML = `<tr><td colspan="15" class="text-center py-6 text-slate-400 text-xs">Belum ada data iuran terdaftar.</td></tr>`;
        return;
    }

    const canEditIuran = typeof canWritePage === 'function'
        ? canWritePage('iuran')
        : Boolean(currentUser && ['admin', 'ketua', 'bendahara'].includes(currentUser.role));

    activeMatrix.slice(0, 10).forEach((userState, index) => {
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
                        class="month-input" 
                        data-val="${valInput}" 
                        value="${valInput}" 
                        maxlength="5"
                        ${!canEditIuran ? 'disabled bg-slate-100 text-slate-500 cursor-not-allowed' : ''}
                        onkeydown="if(event.key==='Enter'){ event.preventDefault(); this.blur(); }"
                        onchange="updateBulanWargaInput(${warga.id}, '${bln}', this)">
                </td>
            `;
        });

        tr.innerHTML = `
            <td class="py-3 px-2 text-center text-slate-500 font-medium">${index + 1}</td>
            <td class="py-3 px-3 font-bold text-slate-900">${warga.nama}</td>
            <td class="py-3 px-2 text-center">
                <span class="px-2 py-0.5 text-[11px] font-bold bg-slate-100 border border-slate-300 text-slate-700 rounded-md">${userState.jenis}</span>
            </td>
            ${htmlBulanan}
        `;
        tbody.appendChild(tr);
    });
}

// ==================== MODAL & EDIT KATEGORI IURAN ====================
function openModalEditIuran(wargaId) {
    const w = dataWarga.find(item => item.id === wargaId);
    const m = loadIuranMatrixForYear(getSelectedIuranYear()).find(item => item.wargaId === wargaId);
    if (w) {
        document.getElementById('edit-iuran-warga-id').value = wargaId;
        document.getElementById('edit-iuran-nama').value = w.nama;
        document.getElementById('edit-iuran-jenis').value = m ? m.jenis : 10;

        let defaultStartBulan = 'jan';
        if (m && m.months) {
            for (let i = 0; i < bulanList.length; i++) {
                const b = bulanList[i];
                if (!m.months[b] || m.months[b].trim() === '') {
                    defaultStartBulan = b;
                    break;
                }
            }
        }
        document.getElementById('edit-iuran-mulai-bulan').value = defaultStartBulan;

        document.getElementById('modal-edit-iuran').classList.remove('hidden');
    }
}

function closeModalEditIuran() {
    document.getElementById('modal-edit-iuran').classList.add('hidden');
}

function saveEditIuranWarga(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('iuran')) return;
    const wargaId = parseInt(document.getElementById('edit-iuran-warga-id').value);
    const namaBaru = document.getElementById('edit-iuran-nama').value;
    const jenisBaru = parseInt(document.getElementById('edit-iuran-jenis').value);
    const mulaiBulanKey = document.getElementById('edit-iuran-mulai-bulan').value;
    const startMonthIndex = bulanList.indexOf(mulaiBulanKey);

    const idxW = dataWarga.findIndex(w => w.id === wargaId);
    if (idxW !== -1) {
        dataWarga[idxW].nama = namaBaru;
    }

    const selectedYear = getSelectedIuranYear();
    const activeMatrix = loadIuranMatrixForYear(selectedYear);
    const itemM = activeMatrix.find(m => m.wargaId === wargaId);

    if (itemM) {
        itemM.jenis = jenisBaru;

        if (!itemM.jenisHistory) {
            itemM.jenisHistory = [{ jenis: 10, startMonthIndex: 0 }];
        }

        itemM.jenisHistory = itemM.jenisHistory.filter(h => h.startMonthIndex < startMonthIndex);
        itemM.jenisHistory.push({
            jenis: jenisBaru,
            startMonthIndex: startMonthIndex
        });

        saveIuranMatrixForYear(selectedYear, activeMatrix);
    }

    if (typeof saveState === 'function') saveState();
    closeModalEditIuran();
    if (typeof renderWargaTable === 'function') renderWargaTable();
    renderIuranTable();
    if (typeof renderDashboardIuranPreview === 'function') renderDashboardIuranPreview();
    if (typeof showToast === 'function') showToast('Jenis iuran berhasil diubah mulai bulan ' + mulaiBulanKey.toUpperCase() + '!');
}

// ==================== MASTER DATA TAHUN BERIKUTNYA ====================
function createNewYearData() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('iuran')) return;
    const currentSel = getSelectedIuranYear();
    const nextYear = (parseInt(currentSel) + 1).toString();
    if (confirm(`Buat master data baru untuk tahun ${nextYear}? Data warga akan disiapkan untuk tahun ${nextYear}.`)) {
        const currentData = loadIuranMatrixForYear(currentSel);
        const newData = currentData.map(m => ({
            wargaId: m.wargaId,
            jenis: m.jenis || 10,
            jenisHistory: [{ jenis: m.jenis || 10, startMonthIndex: 0 }],
            months: { jan: "", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" }
        }));
        saveIuranMatrixForYear(nextYear, newData);
        saveKalengSosialForYear(nextYear, {
            jan: 0, feb: 0, mar: 0, apr: 0, mei: 0, jun: 0,
            jul: 0, agu: 0, sep: 0, okt: 0, nov: 0, des: 0
        });

        const sel = document.getElementById('iuran-filter-tahun');
        if (sel) {
            let exists = false;
            for (let i = 0; i < sel.options.length; i++) {
                if (sel.options[i].value === nextYear) {
                    exists = true;
                    break;
                }
            }
            if (!exists) {
                const opt = document.createElement('option');
                opt.value = nextYear;
                opt.innerText = `Tahun ${nextYear}`;
                sel.appendChild(opt);
            }
            sel.value = nextYear;
        }
        renderIuranTable();
        if (typeof showToast === 'function') showToast(`Master data tahun ${nextYear} berhasil dibuat!`);
    }
}

// ==================== MODAL & KELOLA PESERTA IURAN ====================
function openIuranPesertaModal() {
    const select = document.getElementById('iuran-modal-warga-select');
    if (select && typeof dataWarga !== 'undefined') {
        const selectedYear = getSelectedIuranYear();
        const activeMatrix = loadIuranMatrixForYear(selectedYear);
        const existingIds = activeMatrix.map(m => m.wargaId);

        const availableWarga = dataWarga.filter(w => !existingIds.includes(w.id));

        select.innerHTML = '<option value="">-- Pilih Warga Dari Data --</option>' +
            availableWarga.map(w => `<option value="${w.id}">${w.nama} (Rumah ${w.norumah || '-'})</option>`).join('');
    }

    const modal = document.getElementById('modal-iuran-peserta');
    if (modal) modal.classList.remove('hidden');
}

function closeIuranPesertaModal() {
    const modal = document.getElementById('modal-iuran-peserta');
    if (modal) modal.classList.add('hidden');
}

function handleAddIuranPeserta(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('iuran')) return;
    const wargaId = parseInt(document.getElementById('iuran-modal-warga-select').value);
    const jenis = parseInt(document.getElementById('iuran-modal-jenis').value) || 10;

    if (!wargaId) {
        alert("Pilih warga terlebih dahulu.");
        return;
    }

    const selectedYear = getSelectedIuranYear();
    const activeMatrix = loadIuranMatrixForYear(selectedYear);

    activeMatrix.push({
        wargaId: wargaId,
        jenis: jenis,
        jenisHistory: [{ jenis: jenis, startMonthIndex: 0 }],
        months: { jan: "", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" }
    });

    saveIuranMatrixForYear(selectedYear, activeMatrix);
    closeIuranPesertaModal();

    renderIuranTable();
    if (typeof renderDashboardIuranPreview === 'function') renderDashboardIuranPreview();
    if (typeof showToast === 'function') {
        showToast('Peserta iuran baru berhasil ditambahkan!');
    }
}

// ==================== EXPORT EXCEL / CSV IURAN ====================
function exportIuranExcel() {
    const yearFilter = getSelectedIuranYear() || new Date().getFullYear();
    const matrixToExport = loadIuranMatrixForYear(yearFilter);
    const kalengToExport = loadKalengSosialForYear(yearFilter);

    if (!matrixToExport || matrixToExport.length === 0) {
        alert("Tidak ada data iuran untuk diexport.");
        return;
    }

    let csvContent = `Data Matriks Iuran Warga RT 02 - Tahun ${yearFilter}\n\n`;
    csvContent += "No,Nama Warga,Jenis Iuran,Jan,Feb,Mar,Apr,Mei,Jun,Jul,Agu,Sep,Okt,Nov,Des\n";

    matrixToExport.forEach((m, idx) => {
        const w = dataWarga.find(item => item.id === m.wargaId);
        const nama = w ? w.nama : `Warga ID ${m.wargaId}`;
        const row = [
            idx + 1,
            `"${nama.replace(/"/g, '""')}"`,
            m.jenis || 10,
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

    csvContent += [
        "",
        '"Kaleng Sosial (Bulanan)"',
        "",
        ...bulanList.map(bln => Number(kalengToExport[bln]) || 0)
    ].join(",") + "\n";

    if (typeof downloadCSVFile === 'function') {
        downloadCSVFile(`Matriks_Iuran_RT02_${yearFilter}.csv`, csvContent);
    }
    if (typeof showToast === 'function') {
        showToast("File Excel/CSV Matriks Iuran berhasil diunduh!");
    }
}


function triggerImportIuranCSV() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('iuran')) return;
    const input = document.getElementById('import-iuran-file');
    if (input) {
        input.value = '';
        input.click();
    }
}

function importIuranFromCSV(event) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('iuran')) return;
    const file = event.target.files?.[0];
    if (!file) return;

    const selectedYear = getSelectedIuranYear();
    const activeMatrix = loadIuranMatrixForYear(selectedYear);
    const kalengData = loadKalengSosialForYear(selectedYear);

    const reader = new FileReader();
    reader.onload = function(e) {
        const rows = typeof parseCSVRows === 'function' ? parseCSVRows(e.target.result) : [];
        const candidateEntries = [];
        const kalengParsed = {};

        rows.forEach(cols => {
            if (!cols || cols.length < 15) return;

            if (String(cols[1]).toLowerCase().includes('kaleng sosial')) {
                bulanList.forEach((bln, idx) => {
                    const nominal = parseInt(String(cols[3 + idx] || '0').replace(/[^\d]/g, ''), 10);
                    kalengParsed[bln] = isNaN(nominal) ? 0 : nominal;
                });
                return;
            }

            const rawKey = (cols[1] || '').trim().toLowerCase();
            if (!rawKey || rawKey === 'nama warga') return;

            const warga = dataWarga.find(w =>
                String(w.nama || '').trim().toLowerCase() === rawKey ||
                (w.nik && String(w.nik).trim().toLowerCase() === rawKey) ||
                (w.norumah && String(w.norumah).trim().toLowerCase() === rawKey)
            );
            if (!warga) return;

            const jenis = parseInt(cols[2], 10) || 10;
            const monthsObj = {};
            bulanList.forEach((bln, idx) => {
                monthsObj[bln] = cols[3 + idx] || '';
            });

            candidateEntries.push({
                wargaId: warga.id,
                jenis,
                jenisHistory: [{ jenis, startMonthIndex: 0 }],
                months: monthsObj
            });
        });

        if (!candidateEntries.length && Object.keys(kalengParsed).length === 0) {
            if (typeof showToast === 'function') showToast('Tidak ada data iuran yang cocok dengan data warga.', 'error');
            return;
        }

        if (typeof confirmImportSummary === 'function' && !confirmImportSummary(
            `Matriks Iuran (${selectedYear})`,
            `Peserta iuran cocok: ${candidateEntries.length} baris\nUpdate kaleng sosial: ${Object.keys(kalengParsed).length > 0 ? 'Ya' : 'Tidak'}`
        )) {
            return;
        }

        Object.assign(kalengData, kalengParsed);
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

        saveIuranMatrixForYear(selectedYear, activeMatrix);
        saveKalengSosialForYear(selectedYear, kalengData);
        renderIuranTable();
        if (typeof renderDashboardIuranPreview === 'function') renderDashboardIuranPreview();
        if (typeof showToast === 'function') {
            showToast(`Import ${count} data iuran tahun ${selectedYear} berhasil!`);
        }
    };
    reader.readAsText(file, 'UTF-8');
}
// ==================== HAPUS PESERTA DARI MATRIKS IURAN (KHUSUS ADMIN) ====================
async function hapusPesertaIuran(wargaId) {
    const isAdmin = typeof currentUser !== 'undefined' && currentUser && String(currentUser.role || '').toLowerCase() === 'admin';
    if (!isAdmin) {
        if (typeof showToast === 'function') {
            showToast('Akses ditolak: Hanya user Admin yang dapat menghapus peserta iuran.', 'error');
        } else {
            alert('Akses ditolak: Hanya user Admin yang dapat menghapus peserta iuran.');
        }
        return;
    }

    const selectedYear = getSelectedIuranYear();
    const wargaObj = Array.isArray(dataWarga) ? dataWarga.find(w => w.id === wargaId) : null;
    const namaWarga = wargaObj ? wargaObj.nama : `ID ${wargaId}`;

    if (!confirm(`Hapus "${namaWarga}" dari daftar peserta Iuran RT tahun ${selectedYear}?`)) {
        return;
    }

    const activeMatrix = loadIuranMatrixForYear(selectedYear);
    const updatedMatrix = activeMatrix.filter(m => m.wargaId !== wargaId);
    saveIuranMatrixForYear(selectedYear, updatedMatrix);

    // Hapus baris terkait di Supabase jika koneksi aktif
    if (typeof initSupabaseClient === 'function') {
        const client = initSupabaseClient();
        if (client) {
            try {
                await client
                    .from('iuran_bulanan')
                    .delete()
                    .eq('tahun', Number(selectedYear) || 2026)
                    .eq('warga_id', Number(wargaId));
            } catch (err) {
                console.warn('Gagal menghapus baris iuran di Supabase:', err);
            }
        }
    }

    renderIuranTable();
    if (typeof renderDashboardIuranPreview === 'function') {
        renderDashboardIuranPreview();
    }
    if (typeof showToast === 'function') {
        showToast(`Peserta "${namaWarga}" berhasil dihapus dari Iuran RT ${selectedYear}.`);
    }
}
