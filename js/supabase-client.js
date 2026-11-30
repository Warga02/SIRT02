// js/supabase-client.js
const SUPABASE_CONFIG = {
    url: 'https://YOUR-PROJECT-REF.supabase.co',
    anonKey: 'YOUR-SUPABASE-ANON-KEY',
    enabled: false // Aktifkan menjadi true setelah URL, Anon Key, dan RLS di Supabase siap
};

let supabaseClient = null;

function initSupabaseClient() {
    if (!SUPABASE_CONFIG.enabled) return null;
    if (!window.supabase || !window.supabase.createClient) return null;
    if (!SUPABASE_CONFIG.url || SUPABASE_CONFIG.url.includes('YOUR-PROJECT-REF')) return null;

    if (!supabaseClient) {
        supabaseClient = window.supabase.createClient(
            SUPABASE_CONFIG.url,
            SUPABASE_CONFIG.anonKey
        );
    }
    return supabaseClient;
}

async function pullFromSupabase() {
    const client = initSupabaseClient();
    if (!client) return;

    try {
        const [wargaRes, kasRes, aduRes, infoRes, suratRes] = await Promise.all([
            client.from('warga').select('*').order('id', { ascending: true }),
            client.from('jurnal_kas').select('*').order('tanggal', { ascending: true }),
            client.from('pengaduan').select('*').order('id', { ascending: false }),
            client.from('informasi').select('*').order('id', { ascending: false }),
            client.from('surat_arsip').select('*').order('created_at', { ascending: false })
        ]);

        if (Array.isArray(wargaRes.data) && wargaRes.data.length) {
            dataWarga = wargaRes.data.map(r => ({
                id: r.id,
                nik: r.nik,
                kk: r.no_kk,
                nama: r.nama,
                ttl: r.ttl || '',
                gender: r.gender || '',
                agama: r.agama || '',
                pekerjaan: r.pekerjaan || '',
                norumah: r.no_rumah || '',
                statustinggal: r.status_tinggal || 'Tetap',
                hp: r.no_hp || '',
                bansos: r.bansos || 'Tidak',
                goldarah: r.gol_darah || ''
            }));
        }

        if (Array.isArray(kasRes.data) && kasRes.data.length) {
            jurnalKas = kasRes.data.map(r => ({
                id: r.id,
                tanggal: r.tanggal,
                keterangan: r.keterangan,
                iuran_17an_masuk: Number(r.iuran_17an_masuk) || 0,
                iuran_17an_keluar: Number(r.iuran_17an_keluar) || 0,
                kaleng_sosial_masuk: Number(r.kaleng_sosial_masuk) || 0,
                kas_sosial_masuk: Number(r.kas_sosial_masuk) || 0,
                kas_sosial_keluar: Number(r.kas_sosial_keluar) || 0,
                status: r.status || 'approved'
            }));
        }

        if (Array.isArray(aduRes.data)) {
            dataPengaduan = aduRes.data.map(r => ({
                id: r.id,
                pelapor: r.pelapor,
                subjek: r.subjek,
                isi: r.isi,
                foto: r.foto_url || '',
                status: r.status || 'Menunggu',
                tanggapan: r.tanggapan || '',
                tanggal: r.tanggal_label || ''
            }));
        }

        if (Array.isArray(infoRes.data)) {
            dataInformasi = infoRes.data.map(r => ({
                id: r.id,
                judul: r.judul,
                kategori: r.kategori || 'Pengumuman',
                isi: r.isi,
                foto: r.foto_url || '',
                penulis: r.penulis || '',
                tanggal: r.tanggal || ''
            }));
        }

        if (Array.isArray(suratRes.data)) {
            dataSuratArchive = suratRes.data.map(r => ({
                id: r.id,
                nomor: r.nomor_surat,
                jenis: r.jenis_surat,
                wargaId: r.warga_id,
                wargaNama: r.warga_nama,
                norumah: r.no_rumah || '-',
                catatan: r.catatan || '-',
                tanggal: r.tanggal_terbit || '',
                petugas: r.petugas || ''
            }));
        }

        localStorage.setItem('rt_warga', JSON.stringify(dataWarga));
        localStorage.setItem('rt_jurnal_kas', JSON.stringify(jurnalKas));
        localStorage.setItem('rt_pengaduan', JSON.stringify(dataPengaduan));
        localStorage.setItem('rt_informasi', JSON.stringify(dataInformasi));
        localStorage.setItem('rt_surat_archive', JSON.stringify(dataSuratArchive));
    } catch (err) {
        console.warn('Sinkronisasi awal Supabase gagal, menggunakan cache lokal:', err);
    }
}

async function pushToSupabase() {
    const client = initSupabaseClient();
    if (!client) return;

    try {
        if (Array.isArray(dataWarga) && dataWarga.length) {
            const payloadWarga = dataWarga.map(w => ({
                id: w.id,
                nik: w.nik,
                no_kk: w.kk,
                nama: w.nama,
                ttl: w.ttl || null,
                gender: w.gender || null,
                agama: w.agama || null,
                pekerjaan: w.pekerjaan || null,
                no_rumah: w.norumah || null,
                status_tinggal: w.statustinggal || 'Tetap',
                no_hp: w.hp || null,
                bansos: w.bansos || 'Tidak',
                gol_darah: w.goldarah || null
            }));
            await client.from('warga').upsert(payloadWarga, { onConflict: 'id' });
        }

        if (Array.isArray(jurnalKas) && jurnalKas.length) {
            const payloadKas = jurnalKas.map(k => ({
                id: String(k.id),
                tanggal: k.tanggal,
                keterangan: k.keterangan || '-',
                iuran_17an_masuk: Number(k.iuran_17an_masuk) || 0,
                iuran_17an_keluar: Number(k.iuran_17an_keluar) || 0,
                kaleng_sosial_masuk: Number(k.kaleng_sosial_masuk) || 0,
                kas_sosial_masuk: Number(k.kas_sosial_masuk) || 0,
                kas_sosial_keluar: Number(k.kas_sosial_keluar) || 0,
                status: k.status || 'approved'
            }));
            await client.from('jurnal_kas').upsert(payloadKas, { onConflict: 'id' });
        }

        if (Array.isArray(dataSuratArchive) && dataSuratArchive.length) {
            const payloadSurat = dataSuratArchive.map(s => ({
                id: String(s.id),
                nomor_surat: s.nomor,
                jenis_surat: s.jenis,
                warga_id: s.wargaId || null,
                warga_nama: s.wargaNama,
                no_rumah: s.norumah || null,
                catatan: s.catatan || null,
                tanggal_terbit: s.tanggal || null,
                petugas: s.petugas || null
            }));
            await client.from('surat_arsip').upsert(payloadSurat, { onConflict: 'id' });
        }
    } catch (err) {
        console.warn('Gagal mengirim perubahan ke Supabase:', err);
    }
}
