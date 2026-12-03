const LAPKAS_NAMA_BULAN = {
    '01': 'Januari', '02': 'Februari', '03': 'Maret', '04': 'April',
    '05': 'Mei', '06': 'Juni', '07': 'Juli', '08': 'Agustus',
    '09': 'September', '10': 'Oktober', '11': 'November', '12': 'Desember'
};

function populateLaporanKasYears() {
    const select = document.getElementById('lapkas-filter-tahun');
    if (!select) return;
    const currentVal = select.value || '2026';
    const startYear = 2026;
    const maxYear = Math.max(new Date().getFullYear() + 3, 2030);

    select.innerHTML = '<option value="semua">Semua Tahun</option>';
    for (let y = startYear; y <= maxYear; y++) {
        const opt = document.createElement('option');
        opt.value = String(y);
        opt.textContent = `Tahun ${y}`;
        if (String(y) === currentVal) opt.selected = true;
        select.appendChild(opt);
    }
}

function getLaporanKasDataset() {
    const yearVal = document.getElementById('lapkas-filter-tahun')?.value || '2026';
    const monthVal = document.getElementById('lapkas-filter-bulan')?.value || 'semua';
    const posFilter = document.getElementById('lapkas-filter-pos')?.value || 'semua';
    const searchQuery = (document.getElementById('lapkas-search')?.value || '').toLowerCase().trim();

    const approvedTx = (typeof jurnalKas !== 'undefined' && Array.isArray(jurnalKas) ? jurnalKas : [])
        .filter(item => (item.status || 'approved') === 'approved')
        .slice()
        .sort((a, b) => String(a.tanggal || '').localeCompare(String(b.tanggal || '')));

    let awal17 = 0;
    let awalSosial = 0;
    let awalKaleng = 0;

    let masuk17 = 0, keluar17 = 0;
    let masukSosial = 0, keluarSosial = 0;
    let masukKaleng = 0, keluarKaleng = 0;

    const rawPeriodRows = [];

    approvedTx.forEach(item => {
        const tgl = String(item.tanggal || '');
        const itemYear = tgl.slice(0, 4);
        const itemMonth = tgl.slice(5, 7);

        const m17 = Number(item.iuran_17an_masuk) || 0;
        const k17 = Number(item.iuran_17an_keluar) || 0;
        const mKaleng = Number(item.kaleng_sosial_masuk) || 0;
        const kKaleng = Number(item.kaleng_sosial_keluar) || 0;
        const mSos = Number(item.kas_sosial_masuk) || 0;
        const kSos = Number(item.kas_sosial_keluar) || 0;

        const isBeforePeriod =
            (yearVal !== 'semua' && itemYear < yearVal) ||
            (yearVal !== 'semua' && itemYear === yearVal && monthVal !== 'semua' && itemMonth < monthVal);

        const isInPeriod =
            (yearVal === 'semua' || itemYear === yearVal) &&
            (monthVal === 'semua' || itemMonth === monthVal);

        if (isBeforePeriod) {
            awal17 += (m17 - k17);
            awalSosial += (mSos - kSos);
            awalKaleng += (mKaleng - kKaleng);
        } else if (isInPeriod) {
            masuk17 += m17;
            keluar17 += k17;
            masukSosial += mSos;
            keluarSosial += kSos;
            masukKaleng += mKaleng;
            keluarKaleng += kKaleng;

            const posTags = [];
            if (m17 > 0 || k17 > 0) posTags.push('Kas 17-an');
            if (mSos > 0 || kSos > 0) posTags.push('Kas Sosial');
            if (mKaleng > 0 || kKaleng > 0) posTags.push('Kaleng Sosial');

            rawPeriodRows.push({
                tanggal: tgl,
                keterangan: item.keterangan || '-',
                posLabel: posTags.join(', ') || 'Kas RT',
                posTags,
                masuk17: m17,
                keluar17: k17,
                masukSosial: mSos,
                keluarSosial: kSos,
                masukKaleng: mKaleng,
                keluarKaleng: kKaleng,
                masuk: m17 + mSos + mKaleng,
                keluar: k17 + kSos + kKaleng
            });
        }
    });

    const saldoAwalTotal = awal17 + awalSosial + awalKaleng;
    const totalMasuk = masuk17 + masukSosial + masukKaleng;
    const totalKeluar = keluar17 + keluarSosial + keluarKaleng;
    const saldoAkhirTotal = saldoAwalTotal + totalMasuk - totalKeluar;

    let runningAllSaldo = saldoAwalTotal;
    const enrichedAllRows = rawPeriodRows.map(r => {
        runningAllSaldo += (r.masuk - r.keluar);
        return { ...r, saldo: runningAllSaldo };
    });

    const filteredRows = enrichedAllRows.filter(r => {
        const matchPos = posFilter === 'semua' || r.posTags.includes(posFilter);
        const matchSearch =
            !searchQuery ||
            String(r.keterangan).toLowerCase().includes(searchQuery) ||
            String(r.posLabel).toLowerCase().includes(searchQuery) ||
            String(r.tanggal).toLowerCase().includes(searchQuery);
        return matchPos && matchSearch;
    });

    const periodeLabel =
        yearVal === 'semua'
            ? 'Semua Periode'
            : (monthVal === 'semua' ? `Tahun ${yearVal}` : `${LAPKAS_NAMA_BULAN[monthVal]} ${yearVal}`);

    return {
        periodeLabel,
        posFilter,
        saldoAwalTotal,
        totalMasuk,
        totalKeluar,
        saldoAkhirTotal,
        posSummary: [
            { nama: 'Kas Kegiatan 17-an', awal: awal17, masuk: masuk17, keluar: keluar17, akhir: awal17 + masuk17 - keluar17 },
            { nama: 'Kas Sosial Umum', awal: awalSosial, masuk: masukSosial, keluar: keluarSosial, akhir: awalSosial + masukSosial - keluarSosial },
            { nama: 'Kaleng Sosial Warga', awal: awalKaleng, masuk: masukKaleng, keluar: keluarKaleng, akhir: awalKaleng + masukKaleng - keluarKaleng }
        ],
        rows: filteredRows
    };
}

function renderLaporanKas() {
    populateLaporanKasYears();
    const data = getLaporanKasDataset();

    const fmt = val => 'Rp ' + Number(val || 0).toLocaleString('id-ID');

    const elAwal = document.getElementById('lapkas-saldo-awal');
    const elMasuk = document.getElementById('lapkas-total-masuk');
    const elKeluar = document.getElementById('lapkas-total-keluar');
    const elAkhir = document.getElementById('lapkas-saldo-akhir');
    const elBadge = document.getElementById('lapkas-periode-badge');

    if (elAwal) elAwal.textContent = fmt(data.saldoAwalTotal);
    if (elMasuk) elMasuk.textContent = fmt(data.totalMasuk);
    if (elKeluar) elKeluar.textContent = fmt(data.totalKeluar);
    if (elAkhir) elAkhir.textContent = fmt(data.saldoAkhirTotal);
    if (elBadge) {
        elBadge.textContent = data.posFilter !== 'semua'
            ? `${data.periodeLabel} • ${data.posFilter}`
            : data.periodeLabel;
    }

    const posBody = document.getElementById('lapkas-rekap-pos-body');
    if (posBody) {
        posBody.innerHTML = data.posSummary.map(p => `
            <tr class="hover:bg-slate-50">
                <td class="py-2.5 px-4 font-semibold text-slate-800">${p.nama}</td>
                <td class="py-2.5 px-4 text-right text-slate-600">${fmt(p.awal)}</td>
                <td class="py-2.5 px-4 text-right text-emerald-600 font-semibold">${fmt(p.masuk)}</td>
                <td class="py-2.5 px-4 text-right text-rose-600 font-semibold">${fmt(p.keluar)}</td>
                <td class="py-2.5 px-4 text-right font-extrabold text-slate-900">${fmt(p.akhir)}</td>
            </tr>
        `).join('');
    }

    const detailBody = document.getElementById('lapkas-detail-body');
    if (detailBody) {
        if (data.rows.length === 0) {
            detailBody.innerHTML = `
                <tr>
                    <td colspan="7" class="py-8 text-center text-slate-400 text-xs">
                        Belum ada mutasi kas yang disetujui sesuai filter pada periode ${data.periodeLabel}.
                    </td>
                </tr>
            `;
        } else {
            detailBody.innerHTML = data.rows.map((r, idx) => `
                <tr class="hover:bg-slate-50 transition">
                    <td class="py-2.5 px-3 text-center text-slate-400">${idx + 1}</td>
                    <td class="py-2.5 px-3 whitespace-nowrap text-slate-600">${r.tanggal}</td>
                    <td class="py-2.5 px-3 font-medium text-slate-800">${r.keterangan}</td>
                    <td class="py-2.5 px-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-semibold">${r.posLabel}</span></td>
                    <td class="py-2.5 px-3 text-right text-emerald-600 font-semibold">${r.masuk > 0 ? fmt(r.masuk) : '-'}</td>
                    <td class="py-2.5 px-3 text-right text-rose-600 font-semibold">${r.keluar > 0 ? fmt(r.keluar) : '-'}</td>
                    <td class="py-2.5 px-3 text-right font-extrabold text-slate-900">${fmt(r.saldo)}</td>
                </tr>
            `).join('');
        }
    }
}

function exportLaporanKasCSV() {
    const data = getLaporanKasDataset();
    let csv = `Laporan Pertanggungjawaban Kas RT - ${data.periodeLabel}\n\n`;
    csv += `Saldo Awal,${data.saldoAwalTotal}\n`;
    csv += `Total Pemasukan,${data.totalMasuk}\n`;
    csv += `Total Pengeluaran,${data.totalKeluar}\n`;
    csv += `Saldo Akhir,${data.saldoAkhirTotal}\n\n`;
    csv += `No,Tanggal,Uraian / Keterangan,Pos Kas,Pemasukan (Rp),Pengeluaran (Rp),Saldo Berjalan (Rp)\n`;

    data.rows.forEach((r, i) => {
        const ketSafe = `"${String(r.keterangan).replace(/"/g, '""')}"`;
        const posSafe = `"${String(r.posLabel).replace(/"/g, '""')}"`;
        csv += `${i + 1},${r.tanggal},${ketSafe},${posSafe},${r.masuk},${r.keluar},${r.saldo}\n`;
    });

    if (typeof downloadCSVFile === 'function') {
        downloadCSVFile(`Laporan_Kas_RT_${data.periodeLabel.replace(/\s+/g, '_')}.csv`, csv);
        if (typeof showToast === 'function') showToast('File Excel/CSV Laporan Kas RT berhasil diunduh!');
    }
}

function cetakLaporanKas() {
    const data = getLaporanKasDataset();
    const fmt = val => 'Rp ' + Number(val || 0).toLocaleString('id-ID');

    const settings = JSON.parse(localStorage.getItem('rt_settings') || '{}');
    const appCfg = JSON.parse(localStorage.getItem('rt_app_settings') || '{}');
    const usersList = (typeof dataUsers !== 'undefined' && Array.isArray(dataUsers))
        ? dataUsers
        : (JSON.parse(localStorage.getItem('rt_users') || 'null') || (typeof initialUsers !== 'undefined' ? initialUsers : []));
    const wargaList = (typeof dataWarga !== 'undefined' && Array.isArray(dataWarga))
        ? dataWarga
        : JSON.parse(localStorage.getItem('rt_warga') || '[]');

    const isGenericLabel = (val) => {
        const s = String(val || '').trim().toLowerCase();
        return !s || s === 'ketua rt 02' || s === 'ketua rt' || s === 'bendahara rt 02' || s === 'bendahara rt' || s === 'bendahara';
    };

    const resolveUserPersonName = (userObj) => {
        if (!userObj) return '';
        if (!isGenericLabel(userObj.name)) return String(userObj.name).trim();
        if (userObj.wargaId) {
            const w = wargaList.find(item => String(item.id) === String(userObj.wargaId));
            if (w && w.nama) return String(w.nama).trim();
        }
        return '';
    };

    const userKetua = usersList.find(u => String(u.role || '').toLowerCase() === 'ketua');
    const userBendahara = usersList.find(u => String(u.role || '').toLowerCase() === 'bendahara');

    const namaWilayah = settings.namaWilayah || (appCfg.nomorRT ? `${appCfg.nomorRT} / RW 02` : 'RT 02 / RW 02');
    const ketuaRT = (!isGenericLabel(settings.ketuaRT) && settings.ketuaRT)
        || resolveUserPersonName(userKetua)
        || (!isGenericLabel(appCfg.ketuaRT) && appCfg.ketuaRT)
        || 'Pak Budi Santoso';
    const bendaharaRT = (!isGenericLabel(settings.bendaharaRT) && settings.bendaharaRT)
        || resolveUserPersonName(userBendahara)
        || (!isGenericLabel(appCfg.bendahara) && appCfg.bendahara)
        || 'Ibu Ratna Pertiwi';
    const tglCetak = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });

    const rowsHtml = data.rows.length
        ? data.rows.map((r, i) => `
            <tr>
                <td style="text-align:center">${i + 1}</td>
                <td>${r.tanggal}</td>
                <td>${r.keterangan}</td>
                <td>${r.posLabel}</td>
                <td style="text-align:right">${r.masuk > 0 ? fmt(r.masuk) : '-'}</td>
                <td style="text-align:right">${r.keluar > 0 ? fmt(r.keluar) : '-'}</td>
                <td style="text-align:right;font-weight:bold">${fmt(r.saldo)}</td>
            </tr>`).join('')
        : '<tr><td colspan="7" style="text-align:center;padding:16px">Tidak ada transaksi pada periode ini.</td></tr>';

    const win = window.open('', '_blank');
    win.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Laporan Kas ${namaWilayah} - ${data.periodeLabel}</title>
            <style>
                body { font-family: Arial, sans-serif; font-size: 12px; color: #1e293b; padding: 24px; }
                h2, h4 { margin: 0; text-align: center; }
                .sub { text-align: center; color: #475569; margin: 4px 0 18px; }
                table { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
                th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
                th { background: #f1f5f9; text-align: left; }
                .ttd { width: 100%; margin-top: 32px; border: none; }
                .ttd td { border: none; text-align: center; width: 50%; vertical-align: top; }
                @media print { @page { size: A4 portrait; margin: 15mm; } }
            </style>
        </head>
        <body>
            <h2>LAPORAN PERTANGGUNGJAWABAN KAS ${namaWilayah.toUpperCase()}</h2>
            <p class="sub">Periode: <strong>${data.periodeLabel}</strong></p>

            <table>
                <tr>
                    <th>Saldo Awal</th>
                    <th>Total Pemasukan</th>
                    <th>Total Pengeluaran</th>
                    <th>Saldo Akhir</th>
                </tr>
                <tr>
                    <td><strong>${fmt(data.saldoAwalTotal)}</strong></td>
                    <td><strong>${fmt(data.totalMasuk)}</strong></td>
                    <td><strong>${fmt(data.totalKeluar)}</strong></td>
                    <td><strong>${fmt(data.saldoAkhirTotal)}</strong></td>
                </tr>
            </table>

            <table>
                <thead>
                    <tr>
                        <th style="width:32px;text-align:center">No</th>
                        <th style="width:90px">Tanggal</th>
                        <th>Uraian / Keterangan</th>
                        <th style="width:115px">Pos Kas</th>
                        <th style="width:105px;text-align:right">Pemasukan</th>
                        <th style="width:105px;text-align:right">Pengeluaran</th>
                        <th style="width:115px;text-align:right">Saldo</th>
                    </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
            </table>

            <table class="ttd">
                <tr>
                    <td>Mengetahui,<br>Ketua ${namaWilayah}<br><br><br><br><strong><u>${ketuaRT}</u></strong></td>
                    <td>${tglCetak}<br>Bendahara ${namaWilayah}<br><br><br><br><strong><u>${bendaharaRT}</u></strong></td>
                </tr>
            </table>
            <script>window.onload = function() { window.print(); };<\/script>
        </body>
        </html>
    `);
    win.document.close();
}
