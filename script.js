/**
 * Deprem Sonrası İyileşme Simülasyonu - Client-side Logic
 */

// Fallback Veri Seti (Yerel dosya protokolünde fetch CORS hatası olursa tam uyumluluk için)
const fallbackData = [
    { "Senaryo": "Kullanıcı Senaryosu", "magnitude": 7.4, "aid_speed": 12, "resources": 85, "recovery_time": 63.1 },
    { "Senaryo": "Sim-1", "magnitude": 7.8, "aid_speed": 24, "resources": 40, "recovery_time": 69.2 },
    { "Senaryo": "Sim-2", "magnitude": 6.5, "aid_speed": 10, "resources": 90, "recovery_time": 54.0 },
    { "Senaryo": "Sim-3", "magnitude": 5.2, "aid_speed": 48, "resources": 20, "recovery_time": 40.4 },
    { "Senaryo": "Sim-4", "magnitude": 4.5, "aid_speed": 6, "resources": 100, "recovery_time": 33.8 },
    { "Senaryo": "Sim-5", "magnitude": 8.0, "aid_speed": 72, "resources": 10, "recovery_time": 64.6 },
    { "Senaryo": "Sim-6", "magnitude": 6.1, "aid_speed": 15, "resources": 60, "recovery_time": 52.0 },
    { "Senaryo": "Sim-7", "magnitude": 7.1, "aid_speed": 36, "resources": 50, "recovery_time": 58.8 },
    { "Senaryo": "Sim-8", "magnitude": 5.8, "aid_speed": 12, "resources": 80, "recovery_time": 47.6 },
    { "Senaryo": "Sim-9", "magnitude": 4.1, "aid_speed": 60, "resources": 0, "recovery_time": 29.0 },
    { "Senaryo": "Sim-10", "magnitude": 7.5, "aid_speed": 18, "resources": 70, "recovery_time": 64.4 }
];

let globalSimulationRecords = [];

// DOM Yüklendiğinde
document.addEventListener('DOMContentLoaded', () => {
    initLiveSimulator();
    loadSimulationData();
    initSearch();
});

/**
 * 1. Canlı Simülatör Dinamikleri
 */
function initLiveSimulator() {
    const rangeMag = document.getElementById('rangeMagnitude');
    const rangeAid = document.getElementById('rangeAidSpeed');
    const rangeRes = document.getElementById('rangeResources');

    const lblMag = document.getElementById('lblMagnitude');
    const lblAid = document.getElementById('lblAidSpeed');
    const lblRes = document.getElementById('lblResources');
    const lblRecTime = document.getElementById('lblRecoveryTime');

    function updateSimulation() {
        const mag = parseFloat(rangeMag.value);
        const aid = parseInt(rangeAid.value);
        const res = parseInt(rangeRes.value);

        // Arayüz etiketlerini güncelle
        lblMag.textContent = mag.toFixed(1);
        lblAid.textContent = aid + " Saat";
        lblRes.textContent = "%" + res;

        // Formül: max((magnitude * 10) - (resources / 10) - (aid_speed / 5), 0)
        const recTime = Math.max((mag * 10) - (res / 10) - (aid / 5), 0);
        
        // Değeri ekrana şık bir şekilde yazdır
        lblRecTime.textContent = recTime.toFixed(1);

        // Risk durumuna göre metin rengini hafifçe canlandır
        if (recTime > 60) {
            lblRecTime.style.color = "var(--danger)";
            lblRecTime.style.textShadow = "0 0 30px rgba(239, 68, 68, 0.4)";
        } else if (recTime > 45) {
            lblRecTime.style.color = "var(--warning)";
            lblRecTime.style.textShadow = "0 0 30px rgba(245, 158, 11, 0.4)";
        } else {
            lblRecTime.style.color = "var(--primary)";
            lblRecTime.style.textShadow = "0 0 30px var(--primary-glow)";
        }
    }

    rangeMag.addEventListener('input', updateSimulation);
    rangeAid.addEventListener('input', updateSimulation);
    rangeRes.addEventListener('input', updateSimulation);

    // İlk hesaplamayı yap
    updateSimulation();
}

/**
 * 2. Veri Setinin Yüklenmesi ve Analizi
 */
async function loadSimulationData() {
    try {
        const response = await fetch('simulasyon_sonuc.json');
        if (!response.ok) throw new Error('Ağ yanıtı başarısız');
        const data = await response.json();
        globalSimulationRecords = data;
    } catch (error) {
        console.warn('JSON dosyası fetch edilemedi, statik yedek veri seti kullanılıyor.', error);
        globalSimulationRecords = fallbackData;
    }

    renderTable(globalSimulationRecords);
    calculateSummaryStats(globalSimulationRecords);
}

/**
 * Tabloyu Ekrana Çizdirme
 */
function renderTable(records) {
    const tableBody = document.getElementById('tableBody');
    tableBody.innerHTML = '';

    if (records.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Eşleşen veri bulunamadı.</td></tr>`;
        return;
    }

    records.forEach(row => {
        const tr = document.createElement('tr');
        if (row.Senaryo === "Kullanıcı Senaryosu") {
            tr.className = "user-row";
        }

        // Risk Durumu Belirleme
        let riskClass = "risk-low";
        let riskLabel = "Düşük";
        if (row.recovery_time > 60) {
            riskClass = "risk-high";
            riskLabel = "Kritik";
        } else if (row.recovery_time > 45) {
            riskClass = "risk-medium";
            riskLabel = "Orta";
        }

        tr.innerHTML = `
            <td><strong>${escapeHtml(row.Senaryo)}</strong></td>
            <td>${row.magnitude.toFixed(1)}</td>
            <td>${row.aid_speed} Saat</td>
            <td>%${row.resources}</td>
            <td style="font-weight: 600; color: var(--secondary);">${row.recovery_time.toFixed(1)} Gün</td>
            <td><span class="badge-risk ${riskClass}">${riskLabel}</span></td>
        `;

        tableBody.appendChild(tr);
    });
}

/**
 * İstatistik Kartlarının Dinamik Hesaplanması
 */
function calculateSummaryStats(records) {
    if (!records || records.length === 0) return;

    // Toplam Senaryo
    document.getElementById('valTotalScenarios').textContent = records.length;

    // Ortalama İyileşme Süresi
    const totalRec = records.reduce((sum, r) => sum + r.recovery_time, 0);
    const avgRec = totalRec / records.length;
    document.getElementById('valAvgRecovery').textContent = avgRec.toFixed(1) + " Gün";

    // Kritik / Yüksek Riskli Senaryo Sayısı (recovery_time > 60)
    const criticalCount = records.filter(r => r.recovery_time > 60).length;
    document.getElementById('valCriticalScenarios').textContent = criticalCount;
}

/**
 * 3. Tablo Arama ve Filtreleme
 */
function initSearch() {
    const searchInput = document.getElementById('inputSearch');
    
    searchInput.addEventListener('input', (e) => {
        const searchTerm = e.target.value.toLowerCase().trim();
        
        const filtered = globalSimulationRecords.filter(row => {
            return row.Senaryo.toLowerCase().includes(searchTerm) ||
                   row.magnitude.toString().includes(searchTerm) ||
                   row.recovery_time.toString().includes(searchTerm);
        });

        renderTable(filtered);
    });
}

// XSS Koruması İçin Helper
function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
}
