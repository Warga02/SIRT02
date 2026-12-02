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
