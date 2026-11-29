(function() {
  'use strict';
  const DEFAULT_LAT = -6.2088;
  const DEFAULT_LON = 106.8456;
  const DEFAULT_CITY = 'Jakarta';
  const REFRESH_INTERVAL = 10 * 60 * 1000;
  const getEl = (id) => document.getElementById(id);

  const cityEl = getEl('cityName');
  const visualEl = getEl('weatherVisual');
  const loadingStatus = getEl('loadingStatus');
  const tempDisplay = getEl('tempDisplay');
  const tempValue = getEl('tempValue');
  const conditionText = getEl('conditionText');
  const detailsPanel = getEl('detailsPanel');
  const humidityEl = getEl('humidity');
  const windSpeedEl = getEl('windSpeed');
  const precipitationEl = getEl('precipitation');
  const feelsLikeEl = getEl('feelsLike');
  const refreshBtn = getEl('refreshBtn');
  const themeBtn = getEl('themeBtn');
  const sunTimes = getEl('sunTimes');
  const sunriseEl = getEl('sunrise');
  const sunsetEl = getEl('sunset');
  const forecastPanel = getEl('forecastPanel');
  const forecastScroll = getEl('forecastScroll');
  const chartPanel = getEl('chartPanel');
  const hourlyChart = getEl('hourlyChart');
  const aqiPanel = getEl('aqiPanel');
  const aqiBadge = getEl('aqiBadge');
  const pm25El = getEl('pm25');
  const pm10El = getEl('pm10');
  const ozoneEl = getEl('ozone');
  const searchInput = getEl('searchInput');
  const searchResults = getEl('searchResults');
  const bgEl = document.querySelector('.bg');
  const weatherAlert = getEl('weatherAlert');
  const alertMessage = getEl('alertMessage');
  const mapPanel = getEl('mapPanel');
  const rainRadar = getEl('rainRadar');
  
  let myMap = null;
  let marker = null;
  let autoRefreshTimer = null;
  let lastCoords = { lat: DEFAULT_LAT, lon: DEFAULT_LON, city: DEFAULT_CITY };
  let searchTimeout = null;
  let currentHourlyData = [];

  const manualCities = [
    { name: 'Tangerang Selatan', country: 'Indonesia', lat: -6.2884, lon: 106.7179 },
    { name: 'Tangsel', country: 'Indonesia', lat: -6.2884, lon: 106.7179 }
  ];

  function getWeatherSvg(code, isSmall = false) {
    const w = isSmall ? '40' : '150';
    const h = isSmall ? '40' : '150';
    if (code === 0) {
      return `<svg width="${w}" height="${h}" viewBox="0 0 100 100" fill="none"><g class="sun-rotate"><g stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"><line x1="50" y1="10" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="90"/><line x1="10" y1="50" x2="20" y2="50"/><line x1="80" y1="50" x2="90" y2="50"/><line x1="21" y1="21" x2="28" y2="28"/><line x1="72" y1="72" x2="79" y2="79"/><line x1="21" y1="79" x2="28" y2="72"/><line x1="72" y1="28" x2="79" y2="21"/></g></g><circle cx="50" cy="50" r="22" fill="#fbbf24" class="sun-pulse"/></svg>`;
    }
    if (code >= 1 && code <= 3) {
      return `<svg width="${isSmall?'40':'160'}" height="${isSmall?'40':'120'}" viewBox="0 0 120 100" fill="none"><circle cx="42" cy="38" r="16" fill="#fbbf24" opacity="0.8" class="sun-pulse"/><path d="M88 62c0-9-7-16-16-16-2 0-4 0.5-6 1.5-2-9-10-16-20-16-11 0-20 9-20 20 0 1 0 2 0.3 3C19 57 14 63 14 71c0 9 7 16 16 16h58c8 0 14-6 14-14s-6-13-14-13z" fill="#94a3b8" class="cloud-drift"/></svg>`;
    }
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
      return `<svg width="${w}" height="${isSmall?'40':'130'}" viewBox="0 0 100 100" fill="none"><path d="M80 48c0-8-6-14-14-14-2 0-4 0.5-5.5 1.5-1.5-8-8-14-17-14-9 0-17 7-17 17 0 0.5 0 1 0 1.5C18 42 13 47 13 55c0 8 6 14 14 14h53c7 0 13-6 13-13s-5-13-13-13z" fill="#64748b" class="cloud-drift"/><line x1="30" y1="55" x2="25" y2="75" stroke="#60a5fa" stroke-width="3" stroke-linecap="round" class="rain-drop"/><line x1="50" y1="55" x2="45" y2="75" stroke="#60a5fa" stroke-width="3" stroke-linecap="round" class="rain-drop" style="animation-delay:0.2s"/><line x1="70" y1="55" x2="65" y2="75" stroke="#60a5fa" stroke-width="3" stroke-linecap="round" class="rain-drop" style="animation-delay:0.4s"/></svg>`;
    }
    if (code >= 71 && code <= 77) {
      return `<svg width="${w}" height="${isSmall?'40':'130'}" viewBox="0 0 100 100" fill="none"><path d="M80 48c0-8-6-14-14-14-2 0-4 0.5-5.5 1.5-1.5-8-8-14-17-14-9 0-17 7-17 17 0 0.5 0 1 0 1.5C18 42 13 47 13 55c0 8 6 14 14 14h53c7 0 13-6 13-13s-5-13-13-13z" fill="#94a3b8" class="cloud-drift"/><circle cx="30" cy="60" r="3" fill="#e2e8f0" class="snow-flake"/><circle cx="50" cy="60" r="3" fill="#e2e8f0" class="snow-flake" style="animation-delay:0.3s"/><circle cx="70" cy="60" r="3" fill="#e2e8f0" class="snow-flake" style="animation-delay:0.6s"/></svg>`;
    }
    if (code >= 95) {
      return `<svg width="${w}" height="${isSmall?'40':'140'}" viewBox="0 0 100 100" fill="none"><path d="M80 46c0-8-6-14-14-14-2 0-4 0.5-5.5 1.5-1.5-8-8-14-17-14-9 0-17 7-17 17 0 0.5 0 1 0 1.5C18 40 13 45 13 53c0 8 6 14 14 14h53c7 0 13-6 13-13s-5-13-13-13z" fill="#334155"/><polygon points="56,52 44,74 51,74 46,94 62,66 54,66" fill="#fbbf24" class="lightning"/></svg>`;
    }
    return getWeatherSvg(1, isSmall);
  }

  function getConditionLabel(code) {
    if (code === 0) return 'Cerah';
    if (code === 1) return 'Cerah Berawan';
    if (code === 2) return 'Berawan';
    if (code === 3) return 'Mendung';
    if (code === 45 || code === 48) return 'Kabut';
    if (code >= 51 && code <= 57) return 'Gerimis';
    if (code >= 61 && code <= 67) return 'Hujan';
    if (code >= 71 && code <= 77) return 'Salju';
    if (code >= 80 && code <= 82) return 'Hujan Deras';
    if (code >= 95) return 'Badai Petir';
    return 'Tidak Diketahui';
  }

  function getAqiClass(aqi) {
    if (aqi <= 50) return 'aqi-good';
    if (aqi <= 100) return 'aqi-moderate';
    if (aqi <= 150) return 'aqi-unhealthy-sens';
    if (aqi <= 200) return 'aqi-unhealthy';
    if (aqi <= 300) return 'aqi-very-unhealthy';
    return 'aqi-hazardous';
  }

  function setBackground(code) {
    if (!bgEl) return;
    bgEl.className = 'bg';
    if (code === 0) bgEl.classList.add('weather-clear');
    else if (code >= 1 && code <= 3) bgEl.classList.add('weather-clouds');
    else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) bgEl.classList.add('weather-rain');
    else if (code >= 71 && code <= 77) bgEl.classList.add('weather-snow');
  }
  function renderHourlyChart(hourlyTemps, hourlyTimes) {
  if (!hourlyChart) return;
  currentHourlyData = hourlyTemps.map((t, i) => ({ temp: t, time: hourlyTimes[i] }));
  const temps = hourlyTemps;
  const min = Math.min(...temps);
  const max = Math.max(...temps);
  const range = max - min || 1;
  
  // WIDTH 800 BIAR BISA DIGESER PANJANG
  const width = 800, height = 100, padY = 20;
  const stepX = width / (temps.length - 1);
  
  let points = [];
  temps.forEach((t, i) => {
    const x = i * stepX;
    const y = height - padY - ((t - min) / range) * (height - padY * 2);
    points.push(`${x},${y}`);
  });

  const polyline = `<polyline points="${points.join(' ')}" fill="none" stroke="#a855f7" stroke-width="2" stroke-linejoin="round"/>`;
  const area = `<polygon points="0,${height} ${points.join(' ')} ${width},${height}" fill="url(#chartGrad)" opacity="0.2"/>`;
  const defs = `<defs><linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#a855f7"/><stop offset="100%" stop-color="transparent"/></linearGradient></defs>`;
  
  let dots = '';
  temps.forEach((t, i) => {
    if (i % 3 === 0) {
      const x = i * stepX;
      const y = height - padY - ((t - min) / range) * (height - padY * 2);
      const timeStr = hourlyTimes[i].split('T')[1].substring(0, 5);
      dots += `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`;
      dots += `<text x="${x}" y="${height - 2}" fill="#64748b" font-size="10" text-anchor="middle">${timeStr}</text>`;
    }
  });

  let clickAreas = '';
  temps.forEach((t, i) => {
    const x = i * stepX;
    clickAreas += `<rect x="${x - (stepX/2)}" y="0" width="${stepX}" height="${height}" fill="transparent" class="chart-hitbox" data-index="${i}"/>`;
  });

  hourlyChart.innerHTML = defs + clickAreas + area + polyline + dots;

  const hitboxes = hourlyChart.querySelectorAll('.chart-hitbox');
  hitboxes.forEach(box => {
    box.addEventListener('click', (e) => {
      const index = e.target.getAttribute('data-index');
      const data = currentHourlyData[index];
      if (data) {
        tempValue.textContent = Math.round(data.temp);
        const timeStr = data.time.split('T')[1].substring(0, 5);
        conditionText.textContent = `Prakiraan jam ${timeStr}`;
        if (navigator.vibrate) navigator.vibrate(30);
      }
    });
  });
}

async function fetchAllData(lat, lon, cityName) {
  lastCoords = { lat, lon, city: cityName };
  if (loadingStatus) { loadingStatus.classList.remove('hidden'); loadingStatus.textContent = 'Mengambil data...'; }
  if (visualEl) visualEl.innerHTML = '<div class="status">Memuat visual...</div>';
  
  [tempDisplay, conditionText, detailsPanel, sunTimes, forecastPanel, aqiPanel, chartPanel, weatherAlert].forEach(el => {
    if (el) el.classList.add('hidden');
  });
  
  if (cityEl) cityEl.textContent = cityName || 'Lokasi...';
  if (refreshBtn) refreshBtn.classList.add('spinning');

  try {
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&hourly=temperature_2m&timezone=auto`;
    const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,ozone`;

    const [wRes, aRes] = await Promise.all([fetch(weatherUrl), fetch(aqiUrl)]);
    if (!wRes.ok) throw new Error('Gagal mengambil data cuaca');
    
    const wData = await wRes.json();
    let aData = null;
    if (aRes.ok) aData = await aRes.json();

    const current = wData.current;
    const daily = wData.daily;
    const hourly = wData.hourly;

    if (tempValue) tempValue.textContent = Math.round(current.temperature_2m);
    if (conditionText) conditionText.textContent = getConditionLabel(current.weather_code);
    if (humidityEl) humidityEl.textContent = current.relative_humidity_2m + '%';
    if (windSpeedEl) windSpeedEl.textContent = Math.round(current.wind_speed_10m) + ' km/h';
    if (precipitationEl) precipitationEl.textContent = (current.precipitation || 0) + ' mm';
    if (feelsLikeEl) feelsLikeEl.textContent = Math.round(current.apparent_temperature) + '°C';
    if (visualEl) visualEl.innerHTML = getWeatherSvg(current.weather_code);

    setBackground(current.weather_code);

    const code = current.weather_code;
    const wind = current.wind_speed_10m;
    if (weatherAlert) {
      weatherAlert.classList.add('hidden');
      if (code >= 95) {
        weatherAlert.classList.remove('hidden');
        alertMessage.textContent = 'Badai Petir terdeteksi di area Anda! Harap waspada.';
      } else if (wind > 40) {
        weatherAlert.classList.remove('hidden');
        alertMessage.textContent = `Angin kencang terdeteksi (${Math.round(wind)} km/h). Hati-hati di luar!`;
      } else if (code >= 80 && code <= 82) {
        weatherAlert.classList.remove('hidden');
        alertMessage.textContent = 'Hujan deras sedang berlangsung. Waspada genangan air.';
      }
    }

    if (daily.sunrise && daily.sunset && sunriseEl && sunsetEl) {
      sunriseEl.textContent = daily.sunrise[0].split('T')[1];
      sunsetEl.textContent = daily.sunset[0].split('T')[1];
    }

    if (forecastScroll) {
      forecastScroll.innerHTML = '';
      const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
      for (let i = 0; i < 5; i++) {
        const date = new Date(daily.time[i]);
        const dayName = i === 0 ? 'Hari ini' : days[date.getDay()];
        const maxT = Math.round(daily.temperature_2m_max[i]);
        const minT = Math.round(daily.temperature_2m_min[i]);
        const code = daily.weather_code[i];
        
        forecastScroll.innerHTML += `
          <div class="forecast-card">
            <span class="forecast-day">${dayName}</span>
            <div class="forecast-icon">${getWeatherSvg(code, true)}</div>
            <div class="forecast-temps"><span>${maxT}°</span><span class="min">${minT}°</span></div>
          </div>
        `;
      }
    }

    if (hourly && hourly.temperature_2m) {
      const now = new Date();
      const currentHour = now.getHours();
      
      let tempsToday = hourly.temperature_2m.slice(currentHour, 24);
      let timesToday = hourly.time.slice(currentHour, 24);
      
      let tempsTomorrow = hourly.temperature_2m.slice(24, 24 + currentHour);
      let timesTomorrow = hourly.time.slice(24, 24 + currentHour);

      const combinedTemps = [...tempsToday, ...tempsTomorrow];
      const combinedTimes = [...timesToday, ...timesTomorrow];

      if (combinedTemps.length > 0) {
        renderHourlyChart(combinedTemps, combinedTimes);
      }
    }

    if (mapPanel && rainRadar) {
      mapPanel.classList.remove('hidden');
      if (!myMap) {
        myMap = L.map('rainRadar', { zoomControl: false }).setView([lat, lon], 9);
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { attribution: '© OpenStreetMap © CARTO', maxZoom: 19 }).addTo(myMap);
        fetch('https://api.rainviewer.com/public/weather-maps.json')
          .then(res => res.json())
          .then(data => {
            const latestFrame = data.radar.past[data.radar.past.length - 1];
            L.tileLayer(`https://tilecache.rainviewer.com${latestFrame.path}/256/{z}/{x}/{y}/4/1_1.png`, { opacity: 0.7, transparent: true }).addTo(myMap);
          }).catch(err => console.error('Gagal load radar:', err));
      } else {
        myMap.setView([lat, lon], 9);
      }
      if (marker) myMap.removeLayer(marker);
      marker = L.marker([lat, lon]).addTo(myMap).bindPopup(`<b>${cityName}</b><br>Lokasi Anda`).openPopup();
      setTimeout(() => { myMap.invalidateSize(); }, 200);
    }

    if (aData && aData.current && aqiPanel && aqiBadge) {
      const aqi = aData.current;
      const aqiVal = aqi.us_aqi || 0;
      aqiBadge.textContent = aqiVal;
      aqiBadge.className = 'aqi-badge ' + getAqiClass(aqiVal);
      if (pm25El) pm25El.textContent = (aqi.pm2_5 || 0).toFixed(1);
      if (pm10El) pm10El.textContent = (aqi.pm10 || 0).toFixed(1);
      if (ozoneEl) ozoneEl.textContent = (aqi.ozone || 0).toFixed(1);
      aqiPanel.classList.remove('hidden');
    }

    if (loadingStatus) loadingStatus.classList.add('hidden');
    
    [tempDisplay, conditionText, sunTimes, detailsPanel, forecastPanel, chartPanel].forEach(el => {
      if (el) {
        el.classList.remove('hidden');
        el.classList.remove('fade-in');
        void el.offsetWidth;
        el.classList.add('fade-in');
      }
    });

    scheduleAutoRefresh();

  } catch (err) {
    console.error(err);
    if (visualEl) visualEl.innerHTML = `<div class="status error">Gagal memuat data.<br><small>${err.message}</small></div>`;
    if (loadingStatus) loadingStatus.classList.add('hidden');
  } finally {
    if (refreshBtn) refreshBtn.classList.remove('spinning');
  }
}

function scheduleAutoRefresh() {
  if (autoRefreshTimer) clearTimeout(autoRefreshTimer);
  autoRefreshTimer = setTimeout(() => {
    fetchAllData(lastCoords.lat, lastCoords.lon, lastCoords.city);
  }, REFRESH_INTERVAL);
}
  function initWeather() {
    if (refreshBtn) refreshBtn.classList.add('spinning');
    if (cityEl) cityEl.textContent = 'Mendeteksi lokasi...';
    if (loadingStatus) {
      loadingStatus.classList.remove('hidden');
      loadingStatus.textContent = 'Meminta izin lokasi HP...';
    }
    if (!navigator.geolocation) {
      fetchAllData(DEFAULT_LAT, DEFAULT_LON, DEFAULT_CITY);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchAllData(pos.coords.latitude, pos.coords.longitude, 'Lokasi Anda'),
      () => fetchAllData(DEFAULT_LAT, DEFAULT_LON, DEFAULT_CITY),
      { timeout: 8000, enableHighAccuracy: true, maximumAge: 0 }
    );
  }

  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.trim().toLowerCase();
      clearTimeout(searchTimeout);
      if (query.length < 3) {
        if (searchResults) searchResults.classList.add('hidden');
        return;
      }
      const manualMatch = manualCities.filter(c => c.name.toLowerCase().includes(query));
      searchTimeout = setTimeout(async () => {
        try {
          const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=id`);
          const data = await res.json();
          let allResults = [];
          if (manualMatch.length > 0) allResults = [...manualMatch];
          if (data.results && data.results.length > 0) {
            const apiResults = data.results.map(c => ({
              name: c.name, country: c.country || '', lat: c.latitude, lon: c.longitude
            }));
            apiResults.forEach(apiRes => {
              if (!allResults.some(r => r.lat === apiRes.lat && r.lon === apiRes.lon)) {
                allResults.push(apiRes);
              }
            });
          }
          if (searchResults) {
            if (allResults.length > 0) {
              searchResults.innerHTML = allResults.map(city => `
                <div class="search-item" data-lat="${city.lat}" data-lon="${city.lon}" data-name="${city.name}">
                  ${city.name}, ${city.country}
                </div>
              `).join('');
              searchResults.classList.remove('hidden');
            } else {
              searchResults.innerHTML = '<div class="search-item">Kota tidak ditemukan</div>';
              searchResults.classList.remove('hidden');
            }
          }
        } catch (err) { console.error('Search error', err); }
      }, 500);
    });
  }

  if (searchResults) {
    searchResults.addEventListener('click', (e) => {
      const item = e.target.closest('.search-item');
      if (!item || !item.dataset.lat) return;
      const lat = parseFloat(item.dataset.lat);
      const lon = parseFloat(item.dataset.lon);
      const name = item.dataset.name;
      if (searchInput) searchInput.value = '';
      searchResults.classList.add('hidden');
      fetchAllData(lat, lon, name);
    });
  }

  document.addEventListener('click', (e) => {
    if (searchInput && searchResults && !searchInput.contains(e.target) && !searchResults.contains(e.target)) {
      searchResults.classList.add('hidden');
    }
  });

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      document.body.classList.toggle('light-mode');
      if (document.body.classList.contains('light-mode')) {
        themeBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/></svg>';
      } else {
        themeBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
      }
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      if (lastCoords.lat) fetchAllData(lastCoords.lat, lastCoords.lon, lastCoords.city);
      else initWeather();
    });
  }

  // ===== LOGIKA INTRO SCREEN 2 TAHAP =====
  window.addEventListener('load', () => {
    const ledScreen = document.getElementById('ledScreen');
    const introScreen = document.getElementById('introScreen');
    const enterBtn = document.getElementById('enterBtn');
    const weatherCard = document.getElementById('weatherCard');

    // Tahap 1: LED "XESTROM" muncul 2 detik
    if (ledScreen) {
      setTimeout(() => {
        ledScreen.style.display = 'none'; // Hilangkan LED secara total
        
        // Tahap 2: Langsung munculin layar Welcome
        if (introScreen) {
          introScreen.style.opacity = '1';
          introScreen.style.visibility = 'visible';
        }
      }, 2000); 
    }

    // Tombol "Mulai Sekarang" diklik -> Masuk ke aplikasi cuaca
    if (enterBtn && introScreen) {
      enterBtn.addEventListener('click', () => {
        introScreen.style.transition = 'all 0.8s ease';
        introScreen.style.opacity = '0';
        introScreen.style.transform = 'scale(1.1)';
        
        if (weatherCard) weatherCard.classList.add('show-app');
        
        setTimeout(() => {
          introScreen.remove();
          initWeather();
        }, 800);
      });
    } else {
      if (weatherCard) weatherCard.classList.add('show-app');
      initWeather();
    }
  });

})(); // Penutup akhir