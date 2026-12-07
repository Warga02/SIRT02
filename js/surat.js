const ROMAWI_BULAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function getNextNomorSuratOtomatis() {
    const now = new Date();
    const romawi = ROMAWI_BULAN[now.getMonth()] || 'I';
    const tahun = now.getFullYear();
    const nomorRT = (typeof appSettings !== 'undefined' && appSettings.nomorRT)
        ? String(appSettings.nomorRT).replace(/[^A-Za-z0-9]/g, '').toUpperCase()
        : 'RT02';

    const existingList = Array.isArray(dataSuratArchive) ? dataSuratArchive : [];
    const nextUrut = existingList.length + 1;
    const padded = String(nextUrut).padStart(3, '0');
    return `${padded}/${nomorRT}-RW02/${romawi}/${tahun}`;
}

function terapkanNomorSuratOtomatis() {
    const inputNomor = document.getElementById('surat-nomor');
    if (!inputNomor) return;
    inputNomor.value = getNextNomorSuratOtomatis();
    generateSuratPreview();
}

function catatArsipSurat(warga, jenis, nomor, catatan) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('surat')) return;
    if (!warga) {
        if (typeof showToast === 'function') showToast('Pilih data warga terlebih dahulu sebelum mencatat arsip surat.', 'error');
        return;
    }

    if (!Array.isArray(dataSuratArchive)) {
        dataSuratArchive = [];
    }

    dataSuratArchive.unshift({
        id: 'SRT-' + Date.now(),
        nomor: nomor || getNextNomorSuratOtomatis(),
        jenis: jenis || 'Surat Keterangan Domisili',
        wargaId: warga.id,
        wargaNama: warga.nama,
        norumah: warga.norumah || '-',
        catatan: catatan || '-',
        tanggal: getTanggalHariIniSurat(),
        petugas: (typeof currentUser !== 'undefined' && currentUser) ? currentUser.name : 'Pengurus RT'
    });

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Terbit Surat', `Mencatat surat ${jenis} (${nomor}) untuk ${warga.nama}.`);
    }
    renderArsipSuratList();
    if (typeof showToast === 'function') {
        showToast(`Surat ${nomor} berhasil disimpan ke riwayat arsip.`);
    }
}

async function hapusArsipSurat(id) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('surat')) return;
    if (!Array.isArray(dataSuratArchive)) return;
    if (!window.confirm('Hapus catatan arsip surat ini?')) return;
    dataSuratArchive = dataSuratArchive.filter(item => item.id !== id);
    localStorage.setItem('rt_surat_archive', JSON.stringify(dataSuratArchive));
    if (typeof deleteRecordFromSupabase === 'function') {
        await deleteRecordFromSupabase('surat_arsip', String(id));
    }
    if (typeof saveState === 'function') saveState();
    renderArsipSuratList();
    if (typeof showToast === 'function') showToast('Catatan arsip surat dihapus.', 'info');
}

function renderArsipSuratList() {
    const container = document.getElementById('surat-arsip-list');
    if (!container) return;

    const list = Array.isArray(dataSuratArchive) ? dataSuratArchive : [];
    if (!list.length) {
        container.innerHTML = '<p class="text-xs text-slate-400 py-4 text-center">Belum ada surat yang dicatat ke riwayat arsip.</p>';
        return;
    }

    const canWrite = typeof canWritePage === 'function' ? canWritePage('surat') : true;

    container.innerHTML = list.slice(0, 15).map(item => `
        <div class="p-3 rounded-xl border border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div class="space-y-0.5">
                <div class="flex items-center flex-wrap gap-2">
                    <span class="font-mono font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">${item.nomor}</span>
                    <span class="font-bold text-slate-800">${item.jenis}</span>
                    <span class="text-[11px] text-slate-400">• ${item.tanggal}</span>
                </div>
                <p class="text-slate-600">Pemohon: <strong>${item.wargaNama}</strong> (Blok ${item.norumah}) — <span class="text-slate-500">${item.catatan}</span></p>
            </div>
            ${canWrite ? `
            <button type="button" onclick="hapusArsipSurat('${item.id}')" class="self-end sm:self-center px-2.5 py-1 bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200 rounded-lg text-[11px] font-semibold transition">
                Hapus
            </button>` : ''}
        </div>
    `).join('');
}

function populateSuratForm() {
    const select = document.getElementById('surat-warga-select');
    if (!select) return;
    const id = parseInt(select.value);
    const w = dataWarga.find(item => item.id === id);
    if (w) generateSuratPreview();
}

function getTanggalHariIniSurat() {
    const bulanIndo = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const date = new Date();
    const tanggal = date.getDate();
    const bulan = bulanIndo[date.getMonth()];
    const tahun = date.getFullYear();
    return `${tanggal} ${bulan} ${tahun}`;
}

function generateSuratPreview() {
    const select = document.getElementById('surat-warga-select');
    if (!select) return;
    const id = parseInt(select.value);
    const w = dataWarga.find(item => item.id === id);

    const jenis = document.getElementById('surat-jenis').value;
    const nomorInput = document.getElementById('surat-nomor');
    if (nomorInput && !nomorInput.value.trim()) {
        nomorInput.value = getNextNomorSuratOtomatis();
    }
    const nomor = nomorInput ? nomorInput.value : '';
    const catatan = document.getElementById('surat-catatan').value;

    document.getElementById('prev-surat-nomor').innerText = nomor;
    document.getElementById('prev-keperluan').innerText = jenis;
    document.getElementById('prev-catatan-block').innerText = catatan ? `Catatan: ${catatan}` : 'Catatan: -';

    const elemenTanggal = document.getElementById('prev-tanggal-surat');
    if (elemenTanggal) {
        elemenTanggal.innerText = getTanggalHariIniSurat();
    }

    if (w) {
        document.getElementById('prev-nama').innerText = `: ${w.nama}`;
        document.getElementById('prev-nik').innerText = `: ${w.nik}`;
        document.getElementById('prev-ttl').innerText = `: ${w.ttl}`;
        document.getElementById('prev-gender').innerText = `: ${w.gender}`;
        document.getElementById('prev-pekerjaan').innerText = `: ${w.pekerjaan}`;
        document.getElementById('prev-alamat').innerText = `: Blok ${w.norumah}, RT 02 / RW 02`;
        document.getElementById('prev-ttd-warga').innerText = `( ${w.nama} )`;
    } else {
        document.getElementById('prev-nama').innerText = `: -`;
        document.getElementById('prev-nik').innerText = `: -`;
        document.getElementById('prev-ttl').innerText = `: -`;
        document.getElementById('prev-gender').innerText = `: -`;
        document.getElementById('prev-pekerjaan').innerText = `: -`;
        document.getElementById('prev-alamat').innerText = `: -`;
        document.getElementById('prev-ttd-warga').innerText = `( Nama Warga )`;
    }

    if (typeof applyAppSettings === 'function') applyAppSettings();
        const areaUndangan = document.getElementById('undangan-printable-area');
        if (areaUndangan) {
            areaUndangan.querySelectorAll('.text-wilayah-rt').forEach(el => {
                let txt = String(el.innerText || '');
                txt = txt.replace(/[•·|–—-]\s*Rukun Damai Sejahtera/gi, '');
                txt = txt.replace(/Rukun Damai Sejahtera/gi, '');
                txt = txt.replace(/\s{2,}/g, ' ').trim();
                el.innerText = txt;
            });
        }
}

document.addEventListener('DOMContentLoaded', () => {
    const elemenTanggal = document.getElementById('prev-tanggal-surat');
    if (elemenTanggal) {
        elemenTanggal.innerText = getTanggalHariIniSurat();
    }
    const nomorInput = document.getElementById('surat-nomor');
    if (nomorInput && (!nomorInput.value.trim() || nomorInput.value.trim() === '002/RT02-RW02/X/2026')) {
        nomorInput.value = getNextNomorSuratOtomatis();
    }
    renderArsipSuratList();
});

function cetakSuratPengantar() {
    generateSuratPreview();
    const area = document.getElementById('surat-printable-area');
    if (!area) {
        window.print();
        return;
    }
    const win = window.open('', '_blank', 'width=850,height=950');
    if (!win) {
        window.print();
        return;
    }
    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
        .map(el => {
            if (el.tagName.toLowerCase() === 'link' && el.href) {
                const cloned = el.cloneNode(true);
                cloned.setAttribute('href', el.href);
                return cloned.outerHTML;
            }
            return el.outerHTML;
        })
        .join('\n');
    win.document.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Cetak Surat Pengantar RT</title>
  ${styles}
  <style>
    body { background: #ffffff !important; padding: 24px; margin: 0; color: #0f172a; }
    .no-print { display: none !important; }
    #surat-printable-area { box-shadow: none !important; border: none !important; margin: 0 auto !important; max-width: 720px; }
    @media print {
      @page {
        size: A4 portrait;
        margin: 15mm;
      }
      html, body {
        visibility: visible !important;
        background: #ffffff !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      body * {
        visibility: visible !important;
      }
      #surat-printable-area, #surat-printable-area * {
        visibility: visible !important;
      }
      #surat-printable-area {
        position: static !important;
        width: 100% !important;
        max-width: 100% !important;
        padding: 0 !important;
        border: none !important;
        box-shadow: none !important;
      }
    }
  </style>
</head>
<body>
  ${area.outerHTML}
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 300);
    };
  </script>
</body>
</html>`);
    win.document.close();
}


// ==================== FITUR SURAT UNDANGAN RT ====================

function switchLayananSuratMode(mode) {
    try {
        const m = String(mode || '').toLowerCase();
        const isUndangan = m === 'undangan';
        const isDonasi = m === 'donasi';
        const isPengantar = !isUndangan && !isDonasi;

        const panelPengantar = document.getElementById('panel-surat-pengantar');
        const panelUndangan = document.getElementById('panel-surat-undangan');
        const panelDonasi = document.getElementById('panel-surat-donasi');

        const btnPengantar = document.getElementById('btn-mode-surat-pengantar');
        const btnUndangan = document.getElementById('btn-mode-surat-undangan');
        const btnDonasi = document.getElementById('btn-mode-surat-donasi');

        if (panelPengantar) {
            panelPengantar.classList.toggle('hidden', !isPengantar);
            panelPengantar.style.display = isPengantar ? '' : 'none';
        }
        if (panelUndangan) {
            panelUndangan.classList.toggle('hidden', !isUndangan);
            panelUndangan.style.display = isUndangan ? '' : 'none';
        }
        if (panelDonasi) {
            panelDonasi.classList.toggle('hidden', !isDonasi);
            panelDonasi.style.display = isDonasi ? '' : 'none';
        }

        const inactiveCls = 'flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition flex items-center justify-center gap-2';
        if (btnPengantar) {
            btnPengantar.className = isPengantar
                ? 'flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 text-white shadow-sm transition flex items-center justify-center gap-2'
                : inactiveCls;
        }
        if (btnUndangan) {
            btnUndangan.className = isUndangan
                ? 'flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold bg-sky-600 text-white shadow-sm transition flex items-center justify-center gap-2'
                : inactiveCls;
        }
        if (btnDonasi) {
            btnDonasi.className = isDonasi
                ? 'flex-1 sm:flex-none px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 text-white shadow-sm transition flex items-center justify-center gap-2'
                : inactiveCls;
        }

        if (isUndangan) {
            if (typeof populateUndanganWargaDropdown === 'function') populateUndanganWargaDropdown();
            const nomorInput = document.getElementById('undangan-nomor');
            if (nomorInput && !nomorInput.value.trim() && typeof getNextNomorUndanganOtomatis === 'function') {
                nomorInput.value = getNextNomorUndanganOtomatis();
            }
            if (typeof generateUndanganPreview === 'function') generateUndanganPreview();
        } else if (isDonasi) {
            if (typeof populateDonasiSuratWargaDropdown === 'function') populateDonasiSuratWargaDropdown();
            const nomorDonasi = document.getElementById('donasi-surat-nomor');
            if (nomorDonasi && !nomorDonasi.value.trim() && typeof getNextNomorSuratDonasiOtomatis === 'function') {
                nomorDonasi.value = getNextNomorSuratDonasiOtomatis();
            }
            if (typeof generateSuratDonasiPreview === 'function') generateSuratDonasiPreview();
        }
    } catch (err) {
        console.error('Gagal mengganti mode Layanan Surat:', err);
    }
}

window.switchLayananSuratMode = switchLayananSuratMode;

function getNextNomorUndanganOtomatis() {
    const now = new Date();
    const romawiList = (typeof ROMAWI_BULAN !== 'undefined' && Array.isArray(ROMAWI_BULAN))
        ? ROMAWI_BULAN
        : ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    const romawi = romawiList[now.getMonth()] || 'I';
    const tahun = now.getFullYear();
    const nomorRT = (typeof appSettings !== 'undefined' && appSettings && appSettings.nomorRT)
        ? String(appSettings.nomorRT).replace(/[^A-Za-z0-9]/g, '').toUpperCase()
        : 'RT02';

    const existingList = (typeof dataSuratArchive !== 'undefined' && Array.isArray(dataSuratArchive))
        ? dataSuratArchive
        : [];
    const nextUrut = existingList.length + 1;
    const padded = String(nextUrut).padStart(3, '0');
    return `${padded}/UND-${nomorRT}/${romawi}/${tahun}`;
}

function terapkanNomorUndanganOtomatis() {
    const input = document.getElementById('undangan-nomor');
    if (!input) return;
    input.value = getNextNomorUndanganOtomatis();
    generateUndanganPreview();
}

function populateUndanganWargaDropdown() {
    const select = document.getElementById('undangan-warga-select');
    if (!select) return;
    const currentVal = select.value;
    select.innerHTML = '<option value="">-- Pilih Nama Warga --</option>';
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    listWarga.forEach(w => {
        const opt = document.createElement('option');
        opt.value = w.id;
        opt.textContent = `${w.nama}`;
        if (String(w.id) === String(currentVal)) opt.selected = true;
        select.appendChild(opt);
    });
}

function onUndanganTujuanModeChange() {
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const wargaSel = document.getElementById('undangan-warga-select');
    if (!modeEl || !wargaSel) return;
    if (modeEl.value === 'warga_tertentu') {
        populateUndanganWargaDropdown();
        wargaSel.classList.remove('hidden');
        wargaSel.style.display = '';
    } else {
        wargaSel.classList.add('hidden');
        wargaSel.style.display = 'none';
    }
    generateUndanganPreview();
}

function onUndanganJenisChange() {
    const jenisEl = document.getElementById('undangan-jenis');
    const waktuEl = document.getElementById('undangan-waktu');
    const tempatEl = document.getElementById('undangan-tempat');
    const agendaEl = document.getElementById('undangan-agenda');
    if (!jenisEl) return;

    const val = jenisEl.value;
    if (val.includes('Kerja Bakti')) {
        if (waktuEl) waktuEl.value = '07.00 WIB - Selesai';
        if (tempatEl) tempatEl.value = 'Lingkungan RT 02 / RW 02 (Titik Kumpul Pos Kamling)';
        if (agendaEl) agendaEl.value = '1. Kerja bakti pembersihan saluran air dan jalan lingkungan\n2. Perapian taman dan fasilitas umum RT 02';
    } else if (val.includes('Arisan')) {
        if (waktuEl) waktuEl.value = '19.30 WIB - Selesai';
        if (agendaEl) agendaEl.value = '1. Pembukaan & sambutan tuan rumah\n2. Kocokan arisan rutin & pencatatan iuran\n3. Informasi pengurus RT & ramah tamah';
    }
    generateUndanganPreview();
}

function formatHariTanggalIndo(isoDateStr) {
    if (!isoDateStr) return '-';
    const parts = isoDateStr.split('-');
    if (parts.length !== 3) return isoDateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return isoDateStr;

    const hariIndo = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const bulanIndo = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
    ];
    return `${hariIndo[d.getDay()]}, ${d.getDate()} ${bulanIndo[d.getMonth()]} ${d.getFullYear()}`;
}

function resolveNamaSekretarisRT() {
    if (typeof dataUsers !== 'undefined' && Array.isArray(dataUsers)) {
        const sek = dataUsers.find(u => String(u.role || '').toLowerCase() === 'sekretaris');
        if (sek && sek.name && !sek.name.toLowerCase().includes('sekretaris rt')) {
            return sek.name;
        }
    }
    try {
        const saved = JSON.parse(localStorage.getItem('rt_app_settings') || '{}');
        if (saved && saved.sekretaris) return saved.sekretaris;
    } catch (e) {}
    return 'Bpk. Hendra Gunawan';
}


function getSapaanWargaByGender(wargaObj) {
    if (!wargaObj) return 'Bapak/Ibu';
    const g = String(wargaObj.gender || wargaObj.jenisKelamin || wargaObj.jenis_kelamin || '').trim().toLowerCase();
    if (
        g.startsWith('l') ||
        g.includes('laki') ||
        g.includes('pria') ||
        g.includes('male') ||
        g === 'lk'
    ) {
        return 'Bpk';
    }
    if (
        g.startsWith('p') ||
        g.includes('perempuan') ||
        g.includes('wanita') ||
        g.includes('female') ||
        g === 'pr'
    ) {
        return 'Ibu';
    }
    return 'Bapak/Ibu';
}

function formatSapaanNamaWarga(wargaObj) {
    if (!wargaObj) return 'Bapak/Ibu/Saudara/i Warga RT 02';
    const sapaan = getSapaanWargaByGender(wargaObj);
    return `${sapaan} ${wargaObj.nama}`;
}

function getUndanganKepadaLabel() {
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const wargaSel = document.getElementById('undangan-warga-select');
    if (!modeEl) return 'Warga RT 02';

    if (modeEl.value === 'warga_tertentu') {
        const id = parseInt(wargaSel ? wargaSel.value : '', 10);
        const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
        const w = listWarga.find(item => item.id === id);
        return w ? formatSapaanNamaWarga(w) : 'Warga RT 02';
    }
    if (modeEl.value === 'ketik_nama_warga') {
        const customNama = document.getElementById('undangan-custom-warga')?.value.trim();
        return customNama || 'Warga RT 02';
    }
    if (modeEl.value === 'warga_iuran') {
        const selected = typeof getSelectedWargaUndanganList === 'function' ? getSelectedWargaUndanganList() : [];
        if (!selected.length) return 'Warga RT 02';
        return formatSapaanNamaWarga(selected[_undanganBatchIndex] || selected[0]);
    }
    if (modeEl.value === 'warga_beberapa') {
        const selected = typeof getSelectedWargaUndanganList === 'function' ? getSelectedWargaUndanganList() : [];
        if (!selected.length) return 'Warga RT 02';
        return formatSapaanNamaWarga(selected[_undanganBatchIndex] || selected[0]);
    }
    return modeEl.value || 'Warga RT 02';
}

function generateUndanganPreview() {
    try {
        const jenis = document.getElementById('undangan-jenis')?.value || 'Undangan Rapat Rutin Warga RT 02';
        const nomorInput = document.getElementById('undangan-nomor');
        if (nomorInput && !nomorInput.value.trim()) {
            nomorInput.value = getNextNomorUndanganOtomatis();
        }
        const nomor = nomorInput ? nomorInput.value.trim() : getNextNomorUndanganOtomatis();

        const tglAcaraInput = document.getElementById('undangan-tanggal-acara');
        if (tglAcaraInput && !tglAcaraInput.value) {
            const d = new Date();
            d.setDate(d.getDate() + 2);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            tglAcaraInput.value = `${yyyy}-${mm}-${dd}`;
        }

        const hariTanggal = formatHariTanggalIndo(tglAcaraInput ? tglAcaraInput.value : '');
        const waktu = document.getElementById('undangan-waktu')?.value.trim() || '19.30 WIB - Selesai';
        const tempat = document.getElementById('undangan-tempat')?.value.trim() || 'Balai Pertemuan RT 02';
        const agenda = document.getElementById('undangan-agenda')?.value.trim() || '-';
        const catatan = document.getElementById('undangan-catatan')?.value.trim() || '';
        const showSekretaris = document.getElementById('undangan-ttd-sekretaris')?.checked !== false;

        const elNomor = document.getElementById('prev-undangan-nomor');
        const elPerihal = document.getElementById('prev-undangan-perihal');
        const elTglSurat = document.getElementById('prev-undangan-tanggal-surat');
        const elKepada = document.getElementById('prev-undangan-kepada');
        const elHariTgl = document.getElementById('prev-undangan-hari-tanggal');
        const elWaktu = document.getElementById('prev-undangan-waktu');
        const elTempat = document.getElementById('prev-undangan-tempat');
        const elAgenda = document.getElementById('prev-undangan-agenda');
        const elCatatan = document.getElementById('prev-undangan-catatan');
        const elSekNama = document.getElementById('prev-undangan-nama-sekretaris');
        const elKolomSek = document.getElementById('prev-undangan-kolom-sekretaris');
        const elTtdGrid = document.getElementById('prev-undangan-ttd-grid');

        if (elNomor) elNomor.innerText = `: ${nomor}`;
        if (elPerihal) elPerihal.innerText = `: ${jenis}`;
        if (elTglSurat) elTglSurat.innerText = getTanggalHariIniSurat();
        if (elKepada) elKepada.innerText = getUndanganKepadaLabel();
        if (elHariTgl) elHariTgl.innerText = `: ${hariTanggal}`;
        if (elWaktu) elWaktu.innerText = `: ${waktu}`;
        if (elTempat) elTempat.innerText = `: ${tempat}`;
        if (elAgenda) elAgenda.innerText = `: ${agenda}`;
        if (elSekNama) elSekNama.innerText = resolveNamaSekretarisRT();

        if (elCatatan) {
            if (catatan) {
                elCatatan.innerText = `Catatan: ${catatan}`;
                elCatatan.classList.remove('hidden');
            } else {
                elCatatan.classList.add('hidden');
            }
        }

        if (elKolomSek && elTtdGrid) {
            if (showSekretaris) {
                elKolomSek.classList.remove('hidden');
                elTtdGrid.classList.remove('grid-cols-1');
                elTtdGrid.classList.add('grid-cols-2');
            } else {
                elKolomSek.classList.add('hidden');
                elTtdGrid.classList.remove('grid-cols-2');
                elTtdGrid.classList.add('grid-cols-1');
            }
        }

        if (typeof applyAppSettings === 'function') applyAppSettings();
        const areaUndangan = document.getElementById('undangan-printable-area');
        if (areaUndangan) {
            areaUndangan.querySelectorAll('*').forEach(el => {
                if (el.children.length === 0 && typeof el.innerText === 'string') {
                    let txt = el.innerText;
                    if (/rukun\s+damai\s+sejahtera/i.test(txt)) {
                        txt = txt.replace(/\s*[•·|–—-]\s*Rukun\s+Damai\s+Sejahtera/gi, '');
                        txt = txt.replace(/Rukun\s+Damai\s+Sejahtera\s*[•·|–—-]?\s*/gi, '');
                        txt = txt.replace(/\s{2,}/g, ' ').trim();
                        el.innerText = txt;
                    }
                }
            });
        }
    } catch (err) {
        console.error('Error generateUndanganPreview:', err);
    }
}

function simpanUndanganKeArsip() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('surat')) return;
    generateUndanganPreview();

    const nomor = document.getElementById('undangan-nomor')?.value.trim() || getNextNomorUndanganOtomatis();
    const jenis = document.getElementById('undangan-jenis')?.value || 'Surat Undangan RT';
    const kepada = getUndanganKepadaLabel().replace(/^Bapak\/Ibu\/Saudara\/i\s+/i, '');
    const hariTgl = formatHariTanggalIndo(document.getElementById('undangan-tanggal-acara')?.value || '');
    const waktu = document.getElementById('undangan-waktu')?.value.trim() || '';
    const tempat = document.getElementById('undangan-tempat')?.value.trim() || '';

    const modeEl = document.getElementById('undangan-tujuan-mode');
    const wargaSel = document.getElementById('undangan-warga-select');
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    const wargaObj = (modeEl && modeEl.value === 'warga_tertentu' && wargaSel)
        ? listWarga.find(item => item.id === parseInt(wargaSel.value, 10))
        : null;

    if (typeof dataSuratArchive === 'undefined' || !Array.isArray(dataSuratArchive)) {
        window.dataSuratArchive = dataSuratArchive = [];
    }

    dataSuratArchive.unshift({
        id: 'UND-' + Date.now(),
        nomor: nomor,
        jenis: jenis,
        wargaId: wargaObj ? wargaObj.id : null,
        wargaNama: kepada,
        norumah: wargaObj ? (wargaObj.norumah || '-') : 'Semua Blok',
        catatan: `${hariTgl} (${waktu}) di ${tempat}`,
        tanggal: getTanggalHariIniSurat(),
        petugas: (typeof currentUser !== 'undefined' && currentUser) ? currentUser.name : 'Pengurus RT'
    });

    if (typeof saveState === 'function') saveState();
    if (typeof logUserActivity === 'function') {
        logUserActivity('Terbit Undangan', `Mencatat ${jenis} (${nomor}) untuk ${kepada}.`);
    }
    if (typeof renderArsipSuratList === 'function') renderArsipSuratList();
    if (typeof showToast === 'function') {
        showToast(`Undangan ${nomor} berhasil disimpan ke arsip.`);
    }
}

function salinTeksUndanganWA() {
    generateUndanganPreview();
    const nomor = document.getElementById('undangan-nomor')?.value.trim() || '-';
    const jenis = document.getElementById('undangan-jenis')?.value || 'Undangan RT 02';
    const kepada = getUndanganKepadaLabel();
    const hariTgl = formatHariTanggalIndo(document.getElementById('undangan-tanggal-acara')?.value || '');
    const waktu = document.getElementById('undangan-waktu')?.value.trim() || '-';
    const tempat = document.getElementById('undangan-tempat')?.value.trim() || '-';
    const agenda = document.getElementById('undangan-agenda')?.value.trim() || '-';
    const catatan = document.getElementById('undangan-catatan')?.value.trim() || '';

    const teks = [
        `*PENGURUS RT 02 / RW 02*`,
        `Nomor: ${nomor}`,
        `Perihal: *${jenis}*`,
        ``,
        `Kepada Yth.`,
        `*${kepada}*`,
        `Di Tempat`,
        ``,
        `Assalamu'alaikum Wr. Wb.`,
        `Mengharap kehadiran Bapak/Ibu/Saudara/i pada:`,
        `• *Hari/Tanggal:* ${hariTgl}`,
        `• *Waktu:* ${waktu}`,
        `• *Tempat:* ${tempat}`,
        `• *Agenda:*`,
        `${agenda}`,
        catatan ? `\n_Catatan: ${catatan}_` : '',
        ``,
        `Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya kami ucapkan terima kasih.`,
        `Wassalamu'alaikum Wr. Wb.`
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(teks).then(() => {
            if (typeof showToast === 'function') showToast('Teks undangan berhasil disalin untuk WhatsApp!');
        }).catch(() => {
            window.prompt('Salin teks undangan di bawah ini:', teks);
        });
    } else {
        window.prompt('Salin teks undangan di bawah ini:', teks);
    }
}

// ==================== CETAK UNDANGAN PILIH LEBIH DARI SATU WARGA (SATU-SATU & PRINT ALL) ====================
let _undanganSelectedWargaIds = [];
let _undanganBatchIndex = 0;

function getSelectedWargaUndanganList() {
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    return _undanganSelectedWargaIds
        .map(id => listWarga.find(w => String(w.id) === String(id)))
        .filter(Boolean);
}

function updateUndanganSelectionBadges() {
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const isBatchMode = modeEl && (modeEl.value === 'warga_beberapa' || modeEl.value === 'warga_iuran');
    const selected = getSelectedWargaUndanganList();
    const count = selected.length;

    const countEl = document.getElementById('undangan-selected-count');
    const batchBtnCount = document.getElementById('undangan-batch-count');
    const printAllCount = document.getElementById('undangan-print-all-count');
    const batchBtn = document.getElementById('btn-cetak-undangan-satu-satu');
    const batchNav = document.getElementById('undangan-batch-nav');
    const infoEl = document.getElementById('undangan-antrean-info');

    if (countEl) countEl.innerText = String(count);
    if (batchBtnCount) batchBtnCount.innerText = String(count);
    if (printAllCount) printAllCount.innerText = String(count);

    if (batchBtn) {
        batchBtn.classList.toggle('hidden', !isBatchMode);
        batchBtn.style.display = isBatchMode ? '' : 'none';
    }
    if (batchNav) {
        batchNav.classList.toggle('hidden', !isBatchMode || count === 0);
        batchNav.style.display = (isBatchMode && count > 0) ? '' : 'none';
    }

    if (infoEl && count > 0) {
        if (_undanganBatchIndex < 0) _undanganBatchIndex = 0;
        if (_undanganBatchIndex >= count) _undanganBatchIndex = count - 1;
        const aktif = selected[_undanganBatchIndex];
        infoEl.innerText = `${_undanganBatchIndex + 1} dari ${count} warga (${aktif ? aktif.nama : '-'})`;
    } else if (infoEl) {
        infoEl.innerText = '0 dari 0 warga';
    }
}

function renderDaftarCheckboxWargaUndangan() {
    const listContainer = document.getElementById('undangan-warga-checkbox-list');
    if (!listContainer) return;

    const searchEl = document.getElementById('undangan-cari-warga');
    const q = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];

    const filtered = listWarga.filter(w => {
        if (!q) return true;
        const nama = String(w.nama || '').toLowerCase();
        const blok = String(w.norumah || '').toLowerCase();
        return nama.includes(q) || blok.includes(q);
    });

    if (!filtered.length) {
        listContainer.innerHTML = '<p class="text-[11px] text-slate-400 py-2 text-center">Warga tidak ditemukan.</p>';
        updateUndanganSelectionBadges();
        return;
    }

    listContainer.innerHTML = filtered.map(w => {
        const checked = _undanganSelectedWargaIds.some(id => String(id) === String(w.id));
        const sapaan = typeof getSapaanWargaByGender === 'function' ? getSapaanWargaByGender(w) : '';
        return `
            <label class="flex items-center justify-between gap-2 py-1.5 text-xs cursor-pointer hover:bg-slate-50 px-1 rounded">
                <span class="flex items-center gap-2 min-w-0">
                    <input type="checkbox" ${checked ? 'checked' : ''} onchange="togglePilihWargaUndangan('${w.id}', this.checked)"
                        class="rounded border-slate-300 text-sky-600 focus:ring-sky-500">
                    <span class="font-medium text-slate-700 truncate">${sapaan ? sapaan + ' ' : ''}${w.nama}</span>
                </span>
            </label>
        `;
    }).join('');

    updateUndanganSelectionBadges();
}

function togglePilihWargaUndangan(wargaId, isChecked) {
    const exists = _undanganSelectedWargaIds.some(id => String(id) === String(wargaId));
    if (isChecked && !exists) {
        _undanganSelectedWargaIds.push(wargaId);
    } else if (!isChecked && exists) {
        _undanganSelectedWargaIds = _undanganSelectedWargaIds.filter(id => String(id) !== String(wargaId));
    }
    if (_undanganBatchIndex >= _undanganSelectedWargaIds.length) {
        _undanganBatchIndex = Math.max(0, _undanganSelectedWargaIds.length - 1);
    }
    updateUndanganSelectionBadges();
    generateUndanganPreview();
}

function pilihSemuaWargaUndangan(pilih) {
    const searchEl = document.getElementById('undangan-cari-warga');
    const q = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];

    const targetList = q
        ? listWarga.filter(w =>
            String(w.nama || '').toLowerCase().includes(q) ||
            String(w.norumah || '').toLowerCase().includes(q)
        )
        : listWarga;

    if (pilih) {
        targetList.forEach(w => {
            if (!_undanganSelectedWargaIds.some(id => String(id) === String(w.id))) {
                _undanganSelectedWargaIds.push(w.id);
            }
        });
    } else {
        const targetIds = new Set(targetList.map(w => String(w.id)));
        _undanganSelectedWargaIds = _undanganSelectedWargaIds.filter(id => !targetIds.has(String(id)));
    }
    _undanganBatchIndex = 0;
    renderDaftarCheckboxWargaUndangan();
    generateUndanganPreview();
}

function navigasiUndanganWarga(delta) {
    const selected = getSelectedWargaUndanganList();
    if (!selected.length) return;
    _undanganBatchIndex = (_undanganBatchIndex + delta + selected.length) % selected.length;
    updateUndanganSelectionBadges();
    generateUndanganPreview();
}

function sinkronkanVisibilitasTujuanUndangan() {
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const wargaSel = document.getElementById('undangan-warga-select');
    const multiBox = document.getElementById('undangan-multi-warga-box');
    const iuranBox = document.getElementById('undangan-iuran-warga-box');
    if (!modeEl) return;

    const mode = modeEl.value;
    const showSingle = mode === 'warga_tertentu';
    const showKetikNama = mode === 'ketik_nama_warga';
    const showMulti = mode === 'warga_beberapa';
    const showIuran = mode === 'warga_iuran';

    const customWargaInput = document.getElementById('undangan-custom-warga');
    if (customWargaInput) {
        customWargaInput.classList.toggle('hidden', !showKetikNama);
        customWargaInput.style.display = showKetikNama ? '' : 'none';
    }
    if (wargaSel) {
        wargaSel.classList.toggle('hidden', !showSingle);
        wargaSel.style.display = showSingle ? '' : 'none';
        if (showSingle && typeof populateUndanganWargaDropdown === 'function') {
            populateUndanganWargaDropdown();
        }
    }
    if (multiBox) {
        multiBox.classList.toggle('hidden', !showMulti);
        multiBox.style.display = showMulti ? '' : 'none';
        if (showMulti) {
            renderDaftarCheckboxWargaUndangan();
        }
    }
    if (iuranBox) {
        iuranBox.classList.toggle('hidden', !showIuran);
        iuranBox.style.display = showIuran ? '' : 'none';
        if (showIuran && typeof muatWargaDariIuranUndangan === 'function') {
            muatWargaDariIuranUndangan();
        }
    }
    updateUndanganSelectionBadges();
}

onUndanganTujuanModeChange = function () {
    sinkronkanVisibilitasTujuanUndangan();
    generateUndanganPreview();
};
window.onUndanganTujuanModeChange = onUndanganTujuanModeChange;

function bersihkanTeksUndanganCetak(htmlStr) {
    return String(htmlStr || '')
        .replace(/\s*[•·|–—-]\s*Rukun\s+Damai\s+Sejahtera/gi, '')
        .replace(/Rukun\s+Damai\s+Sejahtera\s*[•·|–—-]?\s*/gi, '');
}

function bangunHalamanCetakUndanganLandscape(itemsHtml, docTitle) {
    itemsHtml = (itemsHtml || []).map(bersihkanTeksUndanganCetak);
    const pages = [];
    for (let i = 0; i < itemsHtml.length; i += 2) {
        const leftCard = `<div class="hvs-card">${itemsHtml[i]}</div>`;
        const rightCard = `<div class="hvs-card">${itemsHtml[i + 1] || ''}</div>`;
        const isLastPage = (i + 2) >= itemsHtml.length;
        pages.push(`
            <section class="hvs-sheet${isLastPage ? '' : ' page-break'}">
                <div class="hvs-row">
                    ${leftCard}
                    ${rightCard}
                </div>
            </section>
        `);
    }

    return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>${docTitle || ''}</title>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: Georgia, "Times New Roman", serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .no-print { display: none !important; }

    /* 1 lembar kertas HVS A4 landscape = 2 undangan berdampingan, rata tengah atas-bawah */
    .hvs-sheet {
      width: 297mm;
      height: 210mm;
      margin: 0 auto;
      padding: 7mm 9mm;
      background: #ffffff;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      overflow: hidden;
    }
    .hvs-row {
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      gap: 8mm;
      width: 100%;
      height: 100%;
    }
    .hvs-card {
      flex: 1 1 0;
      min-width: 0;
      height: 100%;
      padding: 3.5mm 4.5mm;
      border: none !important;
      box-shadow: none !important;
      border-radius: 0 !important;
      background: #ffffff !important;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
    }

    /* Samakan tampilan dengan pratinjau namun tanpa kotak tepi */
    #undangan-printable-area {
      border: none !important;
      box-shadow: none !important;
      border-radius: 0 !important;
      padding: 0 !important;
      margin: 0 !important;
      width: 100% !important;
      max-width: 100% !important;
      font-family: Georgia, "Times New Roman", serif;
      color: #0f172a;
      font-size: 9.2pt;
      line-height: 1.34;
    }

    /* Kop surat */
    #undangan-printable-area > div:first-child {
      text-align: center;
      border-bottom: 1.5pt solid #0f172a !important;
      padding-bottom: 5px;
      margin-bottom: 8px;
    }
    #undangan-printable-area h2 {
      font-size: 11pt !important;
      font-weight: 700 !important;
      text-transform: uppercase;
      letter-spacing: 0.2px;
      margin: 0 0 2px 0 !important;
      line-height: 1.2;
    }
    #undangan-printable-area > div:first-child p {
      font-family: Arial, Helvetica, sans-serif !important;
      font-size: 7.4pt !important;
      color: #475569 !important;
      margin: 0 !important;
      line-height: 1.25;
    }

    /* Baris Nomor / Lampiran / Perihal & Tanggal Surat di kanan */
    #undangan-printable-area > div:nth-child(2) {
      display: flex !important;
      flex-direction: row !important;
      justify-content: space-between !important;
      align-items: flex-start !important;
      gap: 8px;
      margin-bottom: 8px !important;
      font-family: Arial, Helvetica, sans-serif !important;
      font-size: 8.2pt !important;
    }
    #undangan-printable-area > div:nth-child(2) table {
      border-collapse: collapse;
      width: auto;
    }
    #undangan-printable-area > div:nth-child(2) td {
      border: none !important;
      padding: 1px 4px 1px 0 !important;
      vertical-align: top;
      font-size: 8.2pt !important;
    }
    #undangan-printable-area > div:nth-child(2) > div:last-child {
      text-align: right !important;
      white-space: nowrap;
      font-size: 8.2pt !important;
      color: #1e293b;
    }

    /* Kepada Yth. */
    #undangan-printable-area > div:nth-child(3) {
      margin-bottom: 8px !important;
      font-size: 9.2pt !important;
      line-height: 1.32;
    }
    #undangan-printable-area > div:nth-child(3) p {
      margin: 0 0 1px 0 !important;
    }

    /* Salam & Paragraf Pembuka */
    #undangan-printable-area p.italic {
      font-style: italic;
      margin: 0 0 5px 0 !important;
      font-size: 9pt;
    }
    #undangan-printable-area p.text-justify {
      text-align: justify;
      margin: 0 0 7px 0 !important;
      font-size: 9pt;
      line-height: 1.35;
    }

    /* Tabel Hari / Tanggal / Waktu / Tempat / Agenda tanpa garis kotak */
    #undangan-printable-area table.w-full {
      width: 100% !important;
      border-collapse: collapse !important;
      border: none !important;
      background: transparent !important;
      margin: 0 0 8px 0 !important;
      font-family: Arial, Helvetica, sans-serif !important;
      font-size: 8.5pt !important;
    }
    #undangan-printable-area table.w-full tr {
      border: none !important;
      background: transparent !important;
    }
    #undangan-printable-area table.w-full td {
      border: none !important;
      background: transparent !important;
      padding: 2px 6px 2px 0 !important;
      vertical-align: top !important;
      line-height: 1.32;
    }
    #undangan-printable-area table.w-full td:first-child {
      width: 88pt !important;
      color: #334155;
      font-weight: 500;
    }

    /* Catatan opsional */
    #prev-undangan-catatan {
      border: none !important;
      background: transparent !important;
      padding: 2px 0 !important;
      margin: 0 0 7px 0 !important;
      font-size: 8.2pt !important;
      font-style: italic;
    }

    /* Penutup & Tanda Tangan 2 Kolom Sejajar */
    #undangan-printable-area > p:not(.italic):not(.text-justify) {
      margin: 0 0 5px 0 !important;
      font-size: 8.9pt;
      line-height: 1.34;
    }
    #prev-undangan-ttd-grid {
      display: grid !important;
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      align-items: stretch !important;
      gap: 12px !important;
      margin-top: 8px !important;
      font-family: Arial, Helvetica, sans-serif !important;
      font-size: 8.2pt !important;
      text-align: center !important;
    }
    #prev-undangan-ttd-grid.grid-cols-1 {
      grid-template-columns: repeat(1, minmax(0, 1fr)) !important;
    }
    #prev-undangan-ttd-grid > div {
      display: flex !important;
      flex-direction: column !important;
      justify-content: space-between !important;
      align-items: center !important;
      min-height: 54pt !important;
    }
    #prev-undangan-ttd-grid > div > p:first-child {
      margin: 0 !important;
      line-height: 1.25 !important;
      font-weight: 600 !important;
    }
    #prev-undangan-ttd-grid img.ttd-ketua-img {
      height: 34pt !important;
      max-height: 34pt !important;
      width: auto !important;
      max-width: 110pt !important;
      object-fit: contain !important;
      margin: 2pt auto !important;
      display: block !important;
    }
    #prev-undangan-ttd-grid > div > p:last-child {
      margin: 18pt 0 0 0 !important;
      line-height: 1.25 !important;
      font-weight: 700 !important;
      text-decoration: underline !important;
    }

    .hidden { display: none !important; }
    .font-bold { font-weight: 700; }
    .font-semibold { font-weight: 600; }
    .italic { font-style: italic; }
    .underline { text-decoration: underline; }

    @page {
      size: A4 landscape;
      margin: 0mm;
    }
    @media print {
      @page {
        size: A4 landscape;
        margin: 0mm;
      }
      html, body {
        width: 297mm;
        height: 210mm;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }
      .hvs-sheet {
        width: 297mm;
        height: 210mm;
        margin: 0 !important;
        padding: 7mm 9mm !important;
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        justify-content: center !important;
      }
      .hvs-sheet.page-break {
        break-after: page;
        page-break-after: always;
      }
    }
  </style>
</head>
<body>
  ${pages.join('\n')}
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.focus();
        window.print();
      }, 300);
    };
  <\/script>
</body>
</html>`;
}

function cetakSuratUndangan() {
    generateUndanganPreview();
    const area = document.getElementById('undangan-printable-area');
    if (!area) {
        window.print();
        return;
    }
    const win = window.open('', '_blank', 'width=1160,height=820');
    if (!win) {
        window.print();
        return;
    }
    win.document.write(bangunHalamanCetakUndanganLandscape([area.outerHTML], ''));
    win.document.close();
}

function bukaJendelaCetakUndanganTunggal(wargaObj, urutanKe, totalWarga) {
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const prevMode = modeEl ? modeEl.value : '';
    const wargaSel = document.getElementById('undangan-warga-select');
    const prevSelVal = wargaSel ? wargaSel.value : '';

    if (wargaObj && modeEl) {
        modeEl.value = 'warga_tertentu';
        if (wargaSel) {
            populateUndanganWargaDropdown();
            wargaSel.value = String(wargaObj.id);
        }
    }

    generateUndanganPreview();

    const baseNomor = document.getElementById('undangan-nomor')?.value.trim() || getNextNomorUndanganOtomatis();
    const elNomor = document.getElementById('prev-undangan-nomor');
    if (elNomor && totalWarga > 1 && urutanKe) {
        elNomor.innerText = `: ${baseNomor} (${urutanKe}/${totalWarga})`;
    }

    const area = document.getElementById('undangan-printable-area');
    if (area) {
        const win = window.open('', '_blank', 'width=1160,height=820');
        if (win) {
            win.document.write(bangunHalamanCetakUndanganLandscape([area.outerHTML], ''));
            win.document.close();
        } else {
            window.print();
        }
    }

    if (modeEl && prevMode) {
        modeEl.value = prevMode;
        if (wargaSel) wargaSel.value = prevSelVal;
    }
    sinkronkanVisibilitasTujuanUndangan();
    generateUndanganPreview();
}

function cetakUndanganWargaAktif() {
    const selected = getSelectedWargaUndanganList();
    if (!selected.length) {
        if (typeof showToast === 'function') showToast('Pilih minimal satu warga terlebih dahulu.', 'error');
        return;
    }
    if (_undanganBatchIndex < 0 || _undanganBatchIndex >= selected.length) {
        _undanganBatchIndex = 0;
    }
    const warga = selected[_undanganBatchIndex];
    bukaJendelaCetakUndanganTunggal(warga, _undanganBatchIndex + 1, selected.length);
}

function cetakUndanganSatuPerSatu() {
    const selected = getSelectedWargaUndanganList();
    if (selected.length < 2) {
        if (typeof showToast === 'function') {
            showToast('Pilih lebih dari 1 warga pada daftar untuk mencetak satu per satu.', 'error');
        }
        return;
    }

    _undanganBatchIndex = 0;
    sinkronkanVisibilitasTujuanUndangan();
    generateUndanganPreview();

    bukaJendelaCetakUndanganTunggal(selected[0], 1, selected.length);
    if (selected.length > 1) {
        _undanganBatchIndex = 1;
        sinkronkanVisibilitasTujuanUndangan();
        generateUndanganPreview();
        if (typeof showToast === 'function') {
            showToast(`Lembar 1/${selected.length} (${selected[0].nama}) dibuka untuk dicetak. Antrean siap ke warga ke-2 (${selected[1].nama}).`, 'info');
        }
    }
}

function cetakSemuaUndanganTerpilih() {
    const selected = getSelectedWargaUndanganList();
    if (!selected.length) {
        if (typeof showToast === 'function') showToast('Pilih minimal satu warga terlebih dahulu.', 'error');
        return;
    }

    const modeEl = document.getElementById('undangan-tujuan-mode');
    const prevMode = modeEl ? modeEl.value : '';
    const wargaSel = document.getElementById('undangan-warga-select');
    const prevSelVal = wargaSel ? wargaSel.value : '';
    const prevIdx = _undanganBatchIndex;

    const baseNomor = document.getElementById('undangan-nomor')?.value.trim() || getNextNomorUndanganOtomatis();
    const area = document.getElementById('undangan-printable-area');
    if (!area) {
        window.print();
        return;
    }

    const pagesHtml = [];
    for (let i = 0; i < selected.length; i++) {
        const w = selected[i];
        _undanganBatchIndex = i;
        if (modeEl) modeEl.value = 'warga_tertentu';
        if (wargaSel) {
            populateUndanganWargaDropdown();
            wargaSel.value = String(w.id);
        }
        generateUndanganPreview();

        const elNomor = document.getElementById('prev-undangan-nomor');
        if (elNomor && selected.length > 1) {
            elNomor.innerText = `: ${baseNomor} (${i + 1}/${selected.length})`;
        }

        pagesHtml.push(area.outerHTML);
    }

    if (modeEl && prevMode) {
        modeEl.value = prevMode;
        if (wargaSel) wargaSel.value = prevSelVal;
    }
    _undanganBatchIndex = prevIdx;
    sinkronkanVisibilitasTujuanUndangan();
    generateUndanganPreview();

    const win = window.open('', '_blank', 'width=1160,height=820');
    if (!win) {
        window.print();
        return;
    }

    win.document.write(bangunHalamanCetakUndanganLandscape(pagesHtml, ''));
    win.document.close();
}

function getWargaDariIuranWarga(filterMode) {
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    const listIuran = (typeof dataIuranBulanan !== 'undefined' && Array.isArray(dataIuranBulanan))
        ? dataIuranBulanan
        : (typeof iuranBulanan !== 'undefined' && Array.isArray(iuranBulanan) ? iuranBulanan : []);

    if (!listWarga.length) return [];

    const now = new Date();
    const bulanKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const paidIds = new Set();
    const anyIuranIds = new Set();

    listIuran.forEach(item => {
        if (!item) return;
        const wid = item.wargaId ?? item.warga_id;
        if (wid !== undefined && wid !== null) {
            anyIuranIds.add(String(wid));
            const bKey = String(item.bulanKey || item.bulan_key || '');
            const lunas = Boolean(item.lunas || item.tanggalBayar || item.tanggal_bayar || (Number(item.nominal || 0) > 0 && !item.belumBayar));
            if (lunas && (!bKey || bKey.includes(bulanKey))) {
                paidIds.add(String(wid));
            }
        }
    });

    const mode = filterMode || 'semua';
    if (mode === 'lunas_terbaru') {
        return listWarga.filter(w => paidIds.has(String(w.id)));
    }
    if (mode === 'belum_bayar_terbaru') {
        return listWarga.filter(w => !paidIds.has(String(w.id)));
    }
    if (anyIuranIds.size > 0) {
        return listWarga.filter(w => anyIuranIds.has(String(w.id)));
    }
    return listWarga;
}

function muatWargaDariIuranUndangan() {
    const filterEl = document.getElementById('undangan-iuran-filter');
    const modeFilter = filterEl ? filterEl.value : 'semua';
    const listBox = document.getElementById('undangan-iuran-list-preview');
    const countEl = document.getElementById('undangan-iuran-count');

    const hasil = getWargaDariIuranWarga(modeFilter);
    _undanganSelectedWargaIds = hasil.map(w => w.id);
    _undanganBatchIndex = 0;

    if (countEl) countEl.innerText = String(hasil.length);
    if (listBox) {
        if (!hasil.length) {
            listBox.innerHTML = '<p class="text-slate-400 italic">Tidak ada data warga sesuai filter iuran saat ini.</p>';
        } else {
            listBox.innerHTML = hasil.map((w, idx) =>
                `<div class="flex items-center justify-between py-0.5 border-b border-slate-100 last:border-b-0"><span>${idx + 1}. ${formatSapaanNamaWarga(w)}</span></div>`
            ).join('');
        }
    }

    updateUndanganSelectionBadges();
    generateUndanganPreview();
}

const _prevOnUndanganTujuanModeChangeV72 = onUndanganTujuanModeChange;
onUndanganTujuanModeChange = function () {
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const iuranBox = document.getElementById('undangan-iuran-warga-box');
    const mode = modeEl ? modeEl.value : '';

    if (iuranBox) {
        const showIuran = mode === 'warga_iuran';
        iuranBox.classList.toggle('hidden', !showIuran);
        iuranBox.style.display = showIuran ? '' : 'none';
    }

    _prevOnUndanganTujuanModeChangeV72();

    if (mode === 'warga_iuran') {
        muatWargaDariIuranUndangan();
    }
};

const _prevUpdateBadgesV72 = updateUndanganSelectionBadges;
updateUndanganSelectionBadges = function () {
    _prevUpdateBadgesV72();
    const modeEl = document.getElementById('undangan-tujuan-mode');
    const isBatchMode = modeEl && (modeEl.value === 'warga_beberapa' || modeEl.value === 'warga_iuran');
    const count = getSelectedWargaUndanganList().length;

    const batchBtn = document.getElementById('btn-cetak-undangan-satu-satu');
    const batchNav = document.getElementById('undangan-batch-nav');

    if (batchBtn) {
        batchBtn.classList.toggle('hidden', !isBatchMode);
        batchBtn.style.display = isBatchMode ? '' : 'none';
    }
    if (batchNav) {
        batchNav.classList.toggle('hidden', !isBatchMode || count === 0);
        batchNav.style.display = (isBatchMode && count > 0) ? '' : 'none';
    }
};


(function attachUndanganTujuanListener() {
    function bind() {
        const sel = document.getElementById('undangan-tujuan-mode');
        if (sel && !sel.dataset.v76Bound) {
            sel.dataset.v76Bound = '1';
            sel.addEventListener('change', function () {
                if (typeof onUndanganTujuanModeChange === 'function') {
                    onUndanganTujuanModeChange();
                }
            });
            if (typeof sinkronkanVisibilitasTujuanUndangan === 'function') {
                sinkronkanVisibilitasTujuanUndangan();
            }
        }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bind);
    } else {
        bind();
    }
})();


// ==================== SURAT PENGGALANGAN DONASI ====================
function getNextNomorSuratDonasiOtomatis() {
    const now = new Date();
    const bulanRomawi = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][now.getMonth()];
    const tahun = now.getFullYear();

    const listArsip = (typeof dataArsipSurat !== 'undefined' && Array.isArray(dataArsipSurat)) ? dataArsipSurat : [];
    const arsipDonasi = listArsip.filter(item =>
        String(item.kategori || '').toLowerCase() === 'donasi' ||
        String(item.nomor || '').includes('/DON-RT02/')
    );

    let maxUrut = 0;
    arsipDonasi.forEach(item => {
        const match = String(item.nomor || '').match(/^(\d{1,4})\//);
        if (match) {
            const num = parseInt(match[1], 10);
            if (!isNaN(num) && num > maxUrut) maxUrut = num;
        }
    });

    const nextUrut = String(maxUrut + 1).padStart(3, '0');
    return `${nextUrut}/DON-RT02/${bulanRomawi}/${tahun}`;
}

function isiNomorSuratDonasiOtomatis() {
    const nomorInput = document.getElementById('donasi-surat-nomor');
    if (nomorInput) {
        nomorInput.value = getNextNomorSuratDonasiOtomatis();
        generateSuratDonasiPreview();
        if (typeof showToast === 'function') showToast('Nomor surat donasi otomatis diperbarui.');
    }
}

function populateDonasiSuratWargaDropdown() {
    const select = document.getElementById('donasi-surat-warga-select');
    if (!select) return;
    const prevVal = select.value;
    select.innerHTML = '<option value="">-- Pilih Warga --</option>';
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    listWarga.forEach(w => {
        const opt = document.createElement('option');
        opt.value = w.id;
        opt.textContent = `${w.nama}`;
        if (String(w.id) === String(prevVal)) opt.selected = true;
        select.appendChild(opt);
    });
}

let _donasiSelectedWargaIds = [];
let _donasiBatchIndex = 0;

function getSelectedWargaDonasiList() {
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    return _donasiSelectedWargaIds
        .map(id => listWarga.find(w => String(w.id) === String(id)))
        .filter(Boolean);
}

function updateDonasiSelectionBadges() {
    const count = getSelectedWargaDonasiList().length;
    const countEl = document.getElementById('donasi-selected-count');
    if (countEl) countEl.innerText = String(count);
}

function renderDaftarCheckboxWargaDonasi() {
    const listContainer = document.getElementById('donasi-warga-checkbox-list');
    if (!listContainer) return;

    const searchEl = document.getElementById('donasi-cari-warga');
    const q = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];

    const filtered = listWarga.filter(w => {
        if (!q) return true;
        return String(w.nama || '').toLowerCase().includes(q);
    });

    if (!filtered.length) {
        listContainer.innerHTML = '<p class="text-[11px] text-slate-400 py-2 text-center">Warga tidak ditemukan.</p>';
        updateDonasiSelectionBadges();
        return;
    }

    listContainer.innerHTML = filtered.map(w => {
        const checked = _donasiSelectedWargaIds.some(id => String(id) === String(w.id));
        const sapaan = typeof getSapaanWargaByGender === 'function' ? getSapaanWargaByGender(w) : '';
        return `
            <label class="flex items-center justify-between gap-2 py-1.5 text-xs cursor-pointer hover:bg-slate-50 px-1 rounded">
                <span class="flex items-center gap-2 min-w-0">
                    <input type="checkbox" ${checked ? 'checked' : ''} onchange="togglePilihWargaDonasi('${w.id}', this.checked)"
                        class="rounded border-slate-300 text-rose-600 focus:ring-rose-500">
                    <span class="font-medium text-slate-700 truncate">${sapaan ? sapaan + ' ' : ''}${w.nama}</span>
                </span>
            </label>
        `;
    }).join('');

    updateDonasiSelectionBadges();
}

function togglePilihWargaDonasi(wargaId, isChecked) {
    const exists = _donasiSelectedWargaIds.some(id => String(id) === String(wargaId));
    if (isChecked && !exists) {
        _donasiSelectedWargaIds.push(wargaId);
    } else if (!isChecked && exists) {
        _donasiSelectedWargaIds = _donasiSelectedWargaIds.filter(id => String(id) !== String(wargaId));
    }
    if (_donasiBatchIndex >= _donasiSelectedWargaIds.length) {
        _donasiBatchIndex = Math.max(0, _donasiSelectedWargaIds.length - 1);
    }
    updateDonasiSelectionBadges();
    generateSuratDonasiPreview();
}

function pilihSemuaWargaDonasi(pilih) {
    const searchEl = document.getElementById('donasi-cari-warga');
    const q = searchEl ? searchEl.value.toLowerCase().trim() : '';
    const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
    const targetList = q
        ? listWarga.filter(w => String(w.nama || '').toLowerCase().includes(q))
        : listWarga;

    if (pilih) {
        targetList.forEach(w => {
            if (!_donasiSelectedWargaIds.some(id => String(id) === String(w.id))) {
                _donasiSelectedWargaIds.push(w.id);
            }
        });
    } else {
        const targetIds = new Set(targetList.map(w => String(w.id)));
        _donasiSelectedWargaIds = _donasiSelectedWargaIds.filter(id => !targetIds.has(String(id)));
    }
    _donasiBatchIndex = 0;
    renderDaftarCheckboxWargaDonasi();
    generateSuratDonasiPreview();
}

function onDonasiSuratTujuanModeChange() {
    const modeEl = document.getElementById('donasi-surat-tujuan-mode');
    const wargaSel = document.getElementById('donasi-surat-warga-select');
    const multiBox = document.getElementById('donasi-multi-warga-box');
    const customInput = document.getElementById('donasi-surat-custom-penerima');
    if (!modeEl) return;

    const mode = modeEl.value;
    if (wargaSel) {
        const showWarga = mode === 'warga_tertentu';
        wargaSel.classList.toggle('hidden', !showWarga);
        wargaSel.style.display = showWarga ? '' : 'none';
        if (showWarga) populateDonasiSuratWargaDropdown();
    }
    if (multiBox) {
        const showMulti = mode === 'warga_beberapa';
        multiBox.classList.toggle('hidden', !showMulti);
        multiBox.style.display = showMulti ? '' : 'none';
        if (showMulti) renderDaftarCheckboxWargaDonasi();
    }
    if (customInput) {
        const showCustom = mode === 'custom_penerima';
        customInput.classList.toggle('hidden', !showCustom);
        customInput.style.display = showCustom ? '' : 'none';
    }
    generateSuratDonasiPreview();
}

function onDonasiSuratJenisChange() {
    const jenis = document.getElementById('donasi-surat-jenis')?.value || '';
    const kegInput = document.getElementById('donasi-surat-kegiatan');
    const ketInput = document.getElementById('donasi-surat-keterangan');

    if (kegInput) {
        if (jenis.includes('HUT RI')) {
            kegInput.value = 'Peringatan HUT Kemerdekaan RI & Lomba Warga RT 02';
            if (ketInput) ketInput.value = 'Dana yang terkumpul akan digunakan untuk kebutuhan perlombaan anak-anak, dekorasi lingkungan, serta malam tasyakuran warga RT 02.';
        } else if (jenis.includes('Bakti Sosial')) {
            kegInput.value = 'Bakti Sosial & Santunan Warga Membutuhkan RT 02';
            if (ketInput) ketInput.value = 'Seluruh donasi yang terkumpul akan disalurkan secara langsung dalam bentuk paket sembako dan santunan sosial bagi warga yang membutuhkan.';
        } else if (jenis.includes('Fasilitas Umum')) {
            kegInput.value = 'Perbaikan & Pemeliharaan Fasilitas Umum / Pos Kamling RT 02';
            if (ketInput) ketInput.value = 'Donasi swadaya ini dialokasikan untuk pengadaan material perbaikan fasilitas lingkungan dan peningkatan keamanan warga RT 02.';
        } else if (jenis.includes('Bencana Alam')) {
            kegInput.value = 'Aksi Peduli Bencana Alam / Kemanusiaan';
            if (ketInput) ketInput.value = 'Bantuan yang terkumpul akan segera disalurkan kepada saudara-saudara kita yang terdampak musibah secara transparan dan akuntabel.';
        } else if (jenis.includes('Keagamaan')) {
            kegInput.value = 'Peringatan Hari Besar Keagamaan & Pengajian Warga RT 02';
            if (ketInput) ketInput.value = 'Dana partisipasi warga akan dimanfaatkan untuk penyelenggaraan acara keagamaan dan konsumsi jamaah warga RT 02.';
        }
    }
    generateSuratDonasiPreview();
}

function getSuratDonasiKepadaLabel() {
    const modeEl = document.getElementById('donasi-surat-tujuan-mode');
    if (!modeEl) return 'Seluruh Warga / Donatur RT 02';

    if (modeEl.value === 'warga_tertentu') {
        const id = parseInt(document.getElementById('donasi-surat-warga-select')?.value || '', 10);
        const listWarga = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga)) ? dataWarga : [];
        const w = listWarga.find(item => item.id === id);
        return w ? formatSapaanNamaWarga(w) : 'Seluruh Warga / Donatur RT 02';
    }
    if (modeEl.value === 'warga_beberapa') {
        const sel = getSelectedWargaDonasiList();
        if (!sel.length) return 'Seluruh Warga / Donatur RT 02';
        if (_donasiBatchIndex < 0 || _donasiBatchIndex >= sel.length) _donasiBatchIndex = 0;
        return formatSapaanNamaWarga(sel[_donasiBatchIndex]);
    }
    if (modeEl.value === 'custom_penerima') {
        const custom = document.getElementById('donasi-surat-custom-penerima')?.value.trim();
        return custom || 'Bapak/Ibu Donatur';
    }
    return modeEl.value;
}

function generateSuratDonasiPreview() {
    try {
        const jenis = document.getElementById('donasi-surat-jenis')?.value || 'Permohonan Donasi Kegiatan RT 02';
        const nomorInput = document.getElementById('donasi-surat-nomor');
        if (nomorInput && !nomorInput.value.trim()) {
            nomorInput.value = getNextNomorSuratDonasiOtomatis();
        }
        const nomor = nomorInput ? nomorInput.value.trim() : getNextNomorSuratDonasiOtomatis();

        const batasInput = document.getElementById('donasi-surat-batas-tgl');
        if (batasInput && !batasInput.value) {
            const d = new Date();
            d.setDate(d.getDate() + 7);
            batasInput.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        }

        const kegiatan = document.getElementById('donasi-surat-kegiatan')?.value.trim() || 'Kegiatan Sosial Warga RT 02';
        const target = document.getElementById('donasi-surat-target')?.value.trim() || 'Sukarela / Seikhlasnya';
        const batasTgl = formatHariTanggalIndo(batasInput ? batasInput.value : '');
        const saluran = document.getElementById('donasi-surat-saluran')?.value.trim() || 'Tunai melalui Bendahara RT 02';
        const keterangan = document.getElementById('donasi-surat-keterangan')?.value.trim() || '';
        const showSekretaris = document.getElementById('donasi-surat-ttd-sekretaris')?.checked !== false;
        const showKolomTerima = document.getElementById('donasi-surat-lampiran-daftar')?.checked !== false;

        const elNomor = document.getElementById('prev-donasi-nomor');
        const elLampiran = document.getElementById('prev-donasi-lampiran');
        const elPerihal = document.getElementById('prev-donasi-perihal');
        const elTglSurat = document.getElementById('prev-donasi-tanggal-surat');
        const elKepada = document.getElementById('prev-donasi-kepada');
        const elKegInline = document.getElementById('prev-donasi-kegiatan-inline');
        const elKetPara = document.getElementById('prev-donasi-keterangan-paragraf');
        const elKeg = document.getElementById('prev-donasi-kegiatan');
        const elTarget = document.getElementById('prev-donasi-target');
        const elBatas = document.getElementById('prev-donasi-batas-tgl');
        const elSaluran = document.getElementById('prev-donasi-saluran');
        const elSekNama = document.getElementById('prev-donasi-nama-sekretaris');
        const elKolomTerima = document.getElementById('prev-donasi-kolom-terima');
        const elKolomSek = document.getElementById('prev-donasi-kolom-sekretaris');
        const elTtdGrid = document.getElementById('prev-donasi-ttd-grid');

        if (elNomor) elNomor.innerText = `: ${nomor}`;
        if (elLampiran) elLampiran.innerText = showKolomTerima ? ': 1 Lembar Tanda Terima Donasi' : ': -';
        if (elPerihal) elPerihal.innerText = `: ${jenis}`;
        if (elTglSurat) elTglSurat.innerText = getTanggalHariIniSurat();
        if (elKepada) elKepada.innerText = getSuratDonasiKepadaLabel();
        if (elKegInline) elKegInline.innerText = kegiatan;
        if (elKetPara) elKetPara.innerText = keterangan;
        if (elKeg) elKeg.innerText = `: ${kegiatan}`;
        if (elTarget) elTarget.innerText = `: ${target}`;
        if (elBatas) elBatas.innerText = `: ${batasTgl}`;
        if (elSaluran) elSaluran.innerText = `: ${saluran}`;
        if (elSekNama) elSekNama.innerText = resolveNamaSekretarisRT();

        if (elKolomTerima) {
            elKolomTerima.classList.toggle('hidden', !showKolomTerima);
        }

        if (elKolomSek && elTtdGrid) {
            if (showSekretaris) {
                elKolomSek.classList.remove('hidden');
                elTtdGrid.classList.remove('grid-cols-1');
                elTtdGrid.classList.add('grid-cols-2');
            } else {
                elKolomSek.classList.add('hidden');
                elTtdGrid.classList.remove('grid-cols-2');
                elTtdGrid.classList.add('grid-cols-1');
            }
        }

        if (typeof applyAppSettings === 'function') applyAppSettings();
        const areaDonasi = document.getElementById('donasi-printable-area');
        if (areaDonasi) {
            areaDonasi.querySelectorAll('*').forEach(el => {
                if (el.children.length === 0 && typeof el.innerText === 'string') {
                    let txt = el.innerText;
                    if (/rukun\s+damai\s+sejahtera/i.test(txt)) {
                        txt = txt.replace(/\s*[•·|–—-]\s*Rukun\s+Damai\s+Sejahtera/gi, '');
                        txt = txt.replace(/Rukun\s+Damai\s+Sejahtera\s*[•·|–—-]?\s*/gi, '');
                        txt = txt.replace(/\s{2,}/g, ' ').trim();
                        el.innerText = txt;
                    }
                }
            });
        }
    } catch (err) {
        console.error('Error generateSuratDonasiPreview:', err);
    }
}

function simpanSuratDonasiKeArsip() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('surat')) return;
    generateSuratDonasiPreview();

    const nomor = document.getElementById('donasi-surat-nomor')?.value.trim() || getNextNomorSuratDonasiOtomatis();
    const jenis = document.getElementById('donasi-surat-jenis')?.value || 'Surat Penggalangan Donasi';
    const kepada = getSuratDonasiKepadaLabel();
    const kegiatan = document.getElementById('donasi-surat-kegiatan')?.value.trim() || '';

    const itemArsip = {
        id: Date.now(),
        kategori: 'donasi',
        nomor: nomor,
        namaWarga: kepada,
        nik: '-',
        jenis: `${jenis}${kegiatan ? ' (' + kegiatan + ')' : ''}`,
        tanggal: getTanggalHariIniSurat()
    };

    if (typeof dataArsipSurat !== 'undefined' && Array.isArray(dataArsipSurat)) {
        dataArsipSurat.unshift(itemArsip);
        if (typeof saveAllData === 'function') saveAllData();
        renderArsipSuratList();
    }

    const nomorInput = document.getElementById('donasi-surat-nomor');
    if (nomorInput) nomorInput.value = getNextNomorSuratDonasiOtomatis();
    generateSuratDonasiPreview();

    if (typeof showToast === 'function') showToast('Surat Penggalangan Donasi berhasil disimpan ke arsip!');
}

function salinTeksSuratDonasiWA() {
    generateSuratDonasiPreview();
    const nomor = document.getElementById('donasi-surat-nomor')?.value.trim() || '-';
    const jenis = document.getElementById('donasi-surat-jenis')?.value || 'Permohonan Donasi RT 02';
    const kepada = getSuratDonasiKepadaLabel();
    const kegiatan = document.getElementById('donasi-surat-kegiatan')?.value.trim() || '-';
    const target = document.getElementById('donasi-surat-target')?.value.trim() || 'Sukarela / Seikhlasnya';
    const batasTgl = formatHariTanggalIndo(document.getElementById('donasi-surat-batas-tgl')?.value || '');
    const saluran = document.getElementById('donasi-surat-saluran')?.value.trim() || '-';
    const keterangan = document.getElementById('donasi-surat-keterangan')?.value.trim() || '';

    const teks = [
        `*PENGURUS RT 02 / RW 02*`,
        `Nomor: ${nomor}`,
        `Perihal: *${jenis}*`,
        ``,
        `Kepada Yth.`,
        `*${kepada}*`,
        `Di Tempat`,
        ``,
        `Assalamu'alaikum Wr. Wb.`,
        `Dalam rangka mendukung kegiatan *${kegiatan}*, kami mengajak partisipasi dan keikhlasan donasi dari Bapak/Ibu/Saudara/i:`,
        `• *Program:* ${kegiatan}`,
        `• *Sifat / Target:* ${target}`,
        `• *Batas Pengumpulan:* ${batasTgl}`,
        `• *Penyaluran Donasi:*`,
        `${saluran}`,
        keterangan ? `
_${keterangan}_` : '',
        ``,
        `Atas perhatian, keikhlasan, dan dukungan Bapak/Ibu/Saudara/i kami ucapkan terima kasih.`,
        `Wassalamu'alaikum Wr. Wb.`
    ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === '')).join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(teks).then(() => {
            if (typeof showToast === 'function') showToast('Teks surat donasi berhasil disalin untuk WhatsApp!');
        }).catch(() => {
            window.prompt('Salin teks surat donasi di bawah ini:', teks);
        });
    } else {
        window.prompt('Salin teks surat donasi di bawah ini:', teks);
    }
}

function bangunHalamanCetakDonasiA4Portrait(itemsHtml, docTitle) {
    const pages = (itemsHtml || []).map(itemHtml => {
        const cleanItem = typeof bersihkanTeksUndanganCetak === 'function'
            ? bersihkanTeksUndanganCetak(itemHtml)
            : String(itemHtml || '');
        return `<section class="donasi-a4-sheet"><div class="donasi-a4-card">${cleanItem}</div></section>`;
    }).join('');

    return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${docTitle || 'Surat Penggalangan Donasi'}</title>
<style>
  @page {
    size: A4 portrait;
    margin: 0;
  }
  * {
    box-sizing: border-box;
  }
  html, body {
    margin: 0;
    padding: 0;
    width: 210mm;
    background: #ffffff;
    color: #0f172a;
    font-family: Georgia, "Times New Roman", Times, serif;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .donasi-print-container {
    width: 210mm;
    margin: 0 auto;
    background: #ffffff;
  }
  .donasi-a4-sheet {
    width: 210mm;
    height: 297mm;
    padding: 12mm 16mm;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .donasi-a4-sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .donasi-a4-card {
    width: 100%;
    max-width: 178mm;
    margin: 0 auto;
    padding: 16px 20px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 10px;
    color: #0f172a;
    font-family: Georgia, "Times New Roman", Times, serif;
    font-size: 13px;
    line-height: 1.55;
  }
  .donasi-a4-card .font-sans {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  }
  .donasi-a4-card .font-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }
  .donasi-a4-card .text-center { text-align: center; }
  .donasi-a4-card .sm\:text-right { text-align: right; }
  .donasi-a4-card .text-justify { text-align: justify; }
  .donasi-a4-card .uppercase { text-transform: uppercase; }
  .donasi-a4-card .italic { font-style: italic; }
  .donasi-a4-card .underline { text-decoration: underline; text-underline-offset: 3px; }
  .donasi-a4-card .font-bold { font-weight: 700; }
  .donasi-a4-card .font-semibold { font-weight: 600; }
  .donasi-a4-card .font-medium { font-weight: 500; }
  .donasi-a4-card .text-xs { font-size: 11.5px; line-height: 1.45; }
  .donasi-a4-card .text-sm { font-size: 13px; line-height: 1.55; }
  .donasi-a4-card .text-base { font-size: 15px; }
  .donasi-a4-card .md\:text-lg { font-size: 16.5px; }
  .donasi-a4-card .text-slate-600 { color: #475569; }
  .donasi-a4-card .text-slate-700 { color: #334155; }
  .donasi-a4-card .text-slate-900 { color: #0f172a; }
  .donasi-a4-card .whitespace-pre-line { white-space: pre-line; }
  .donasi-a4-card .border-b-2 { border-bottom: 2px solid #000000; }
  .donasi-a4-card .pb-3 { padding-bottom: 10px; }
  .donasi-a4-card .mb-1 { margin-bottom: 3px; }
  .donasi-a4-card .mb-3 { margin-bottom: 10px; }
  .donasi-a4-card .mb-4 { margin-bottom: 12px; }
  .donasi-a4-card .mb-5 { margin-bottom: 14px; }
  .donasi-a4-card .mb-6 { margin-bottom: 18px; }
  .donasi-a4-card .pt-8 { padding-top: 28px; }
  .donasi-a4-card .py-0\.5 { padding-top: 2px; padding-bottom: 2px; }
  .donasi-a4-card .py-1 { padding-top: 3px; padding-bottom: 3px; }
  .donasi-a4-card .pr-2 { padding-right: 8px; }
  .donasi-a4-card .w-20 { width: 76px; }
  .donasi-a4-card .w-36 { width: 150px; }
  .donasi-a4-card .w-40 { width: 156px; }
  .donasi-a4-card .w-full { width: 100%; }
  .donasi-a4-card .flex { display: flex; }
  .donasi-a4-card .sm\:flex-row { flex-direction: row; justify-content: space-between; align-items: flex-start; gap: 12px; }
  .donasi-a4-card .grid { display: grid; }
  .donasi-a4-card .grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .donasi-a4-card .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
  .donasi-a4-card .gap-6 { gap: 24px; }
  .donasi-a4-card .items-stretch { align-items: stretch; }
  .donasi-a4-card .align-top { vertical-align: top; }
  .donasi-a4-card .leading-snug { line-height: 1.35; }
  .donasi-a4-card .min-h-\[7\.5rem\] { min-height: 92px; }
  .donasi-a4-card .flex-col { display: flex; flex-direction: column; }
  .donasi-a4-card .justify-between { justify-content: space-between; }
  .donasi-a4-card .hidden { display: none !important; }
  .donasi-a4-card table { border-collapse: collapse; }
  .donasi-a4-card .h-12 { height: 48px; }
  .donasi-a4-card .items-center { align-items: center; }
  .donasi-a4-card .justify-center { justify-content: center; }
  .donasi-a4-card .my-0\.5 { margin-top: 2px; margin-bottom: 2px; }
  .donasi-a4-card .mx-auto { margin-left: auto; margin-right: auto; }
  .donasi-a4-card img.ttd-ketua-img {
    height: 48px !important;
    max-height: 48px !important;
    width: auto !important;
    max-width: 150px !important;
    object-fit: contain !important;
    margin: 2px auto !important;
    display: block !important;
  }

  @media print {
    @page {
      size: A4 portrait;
      margin: 0;
    }
    html, body {
      width: 210mm;
      height: 297mm;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
    }
    .donasi-a4-sheet {
      width: 210mm !important;
      height: 297mm !important;
      padding: 12mm 16mm !important;
      page-break-after: always !important;
      break-after: page !important;
    }
    .donasi-a4-sheet:last-child {
      page-break-after: auto !important;
      break-after: auto !important;
    }
    .donasi-a4-card {
      border: 1px solid #e2e8f0 !important;
      border-radius: 10px !important;
      box-shadow: none !important;
    }
  }
</style>
</head>
<body>
  <main class="donasi-print-container">
    ${pages}
  </main>
  <script>
    window.addEventListener('load', function () {
      setTimeout(function () {
        window.print();
      }, 250);
    });
  </script>
</body>
</html>`;
}

function cetakSuratDonasi() {
    const area = document.getElementById('donasi-printable-area');
    if (!area) {
        window.print();
        return;
    }

    const modeEl = document.getElementById('donasi-surat-tujuan-mode');
    const selectedDonasi = (modeEl && modeEl.value === 'warga_beberapa' && typeof getSelectedWargaDonasiList === 'function')
        ? getSelectedWargaDonasiList()
        : [];
    const itemsHtml = [];

    if (selectedDonasi.length > 0) {
        const prevIdx = typeof _donasiBatchIndex !== 'undefined' ? _donasiBatchIndex : 0;
        const baseNomor = document.getElementById('donasi-surat-nomor')?.value.trim() || getNextNomorSuratDonasiOtomatis();
        for (let i = 0; i < selectedDonasi.length; i++) {
            if (typeof _donasiBatchIndex !== 'undefined') _donasiBatchIndex = i;
            generateSuratDonasiPreview();
            const elNomor = document.getElementById('prev-donasi-nomor');
            if (elNomor && selectedDonasi.length > 1) {
                elNomor.innerText = `: ${baseNomor} (${i + 1}/${selectedDonasi.length})`;
            }
            const clone = area.cloneNode(true);
            clone.querySelectorAll('img').forEach(im => { const raw = im.getAttribute('src'); if (raw) im.src = new URL(raw, window.location.href).href; });
            clone.removeAttribute('id');
            itemsHtml.push(clone.outerHTML);
        }
        if (typeof _donasiBatchIndex !== 'undefined') _donasiBatchIndex = prevIdx;
        generateSuratDonasiPreview();
    } else {
        generateSuratDonasiPreview();
        const clone = area.cloneNode(true);
            clone.querySelectorAll('img').forEach(im => { const raw = im.getAttribute('src'); if (raw) im.src = new URL(raw, window.location.href).href; });
        clone.removeAttribute('id');
        itemsHtml.push(clone.outerHTML);
    }

    const win = window.open('', '_blank', 'width=880,height=1160');
    if (!win) {
        window.print();
        return;
    }
    win.document.write(bangunHalamanCetakDonasiA4Portrait(itemsHtml, 'Surat Penggalangan Donasi'));
    win.document.close();
}
