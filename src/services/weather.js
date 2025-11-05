// src/services/weather.js

// 환경변수 사용
const BASE_URL = process.env.REACT_APP_OW_BASE || 'https://api.openweathermap.org';
const API_KEY = process.env.REACT_APP_OW_KEY;

if (!API_KEY) {
    console.error("환경변수 REACT_APP_OW_KEY가 설정되지 않았습니다.");
}

// -------------------------------------------------------------------
// 1. Core API 호출 함수 (내부 사용 및 개별 export)
// -------------------------------------------------------------------

/**
 * Geocoding API를 사용하여 도시명(city)을 위경도(lat/lon)로 변환합니다.
 */
async function getCoordsByCity(city, signal) { 
    if (!API_KEY) throw new Error("API Key가 설정되지 않았습니다.");
    const geoUrl = `${BASE_URL}/geo/1.0/direct?q=${city}&limit=1&appid=${API_KEY}`;
    
    try {
        const response = await fetch(geoUrl, { signal });
        
        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(errorBody.message || `API Error: ${response.status}`);
        }

        const data = await response.json();
        if (data.length === 0) {
            throw new Error(`도시 "${city}"에 대한 좌표를 찾을 수 없습니다.`);
        }
        
        const { lat, lon } = data[0];
        return { lat, lon };

    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('요청이 취소되거나 시간 초과되었습니다.');
        }
        throw error;
    }
}

/**
 * 위경도 정보로 현재 날씨 데이터를 가져오는 함수 (WeatherCard용)
 */
async function fetchCurrentWeather(lat, lon, units = 'metric', signal) { 
    if (!API_KEY) throw new Error("API Key가 설정되지 않았습니다.");
    const weatherUrl = `${BASE_URL}/data/2.5/weather?lat=${lat}&lon=${lon}&units=${units}&lang=kr&appid=${API_KEY}`;

    try {
        const response = await fetch(weatherUrl, { signal });

        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(errorBody.message || `API Error: ${response.status}`);
        }

        return await response.json();

    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('현재 날씨 요청이 취소되거나 시간 초과되었습니다.');
        }
        throw error;
    }
}


/**
 * 위경도 정보로 5일/3시간 간격 예보 데이터를 가져오는 함수 (ForecastDisplay용)
 */
async function getForecastByCoords(lat, lon, units = 'metric', signal) { 
    if (!API_KEY) throw new Error("API Key가 설정되지 않았습니다.");
    const forecastUrl = `${BASE_URL}/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&lang=kr&appid=${API_KEY}`;

    try {
        const response = await fetch(forecastUrl, { signal });

        if (!response.ok) {
            const errorBody = await response.json();
            throw new Error(errorBody.message || `API Error: ${response.status}`);
        }

        return await response.json();

    } catch (error) {
        if (error.name === 'AbortError') {
            throw new Error('예보 요청이 취소되거나 시간 초과되었습니다.');
        }
        throw error;
    }
}

// -------------------------------------------------------------------
// 2. 캐싱 로직 포함 통합 함수
// -------------------------------------------------------------------

const CACHE_KEY_PREFIX = 'forecast_cache_';
const CACHE_DURATION = 3600 * 1000; // 1시간 (로컬 캐시 확장 과제)

/**
 * Geocoding, 5일 예보, 로컬 캐시를 통합한 메인 함수 (도시명 기반)
 */
async function fetchForecast(city, units = 'metric', signal) {
    if (!city) throw new Error("도시명을 입력해주세요.");

    const cacheKey = CACHE_KEY_PREFIX + city.toLowerCase();
    
    // 로컬 캐시 확인
    const cachedItem = localStorage.getItem(cacheKey);
    const now = Date.now();
    
    if (cachedItem) {
        try {
            const { data, timestamp } = JSON.parse(cachedItem);
            if (now - timestamp < CACHE_DURATION) {
                return data; 
            }
        } catch (e) {
            localStorage.removeItem(cacheKey);
        }
    }

    // 1. Geocoding
    const { lat, lon } = await getCoordsByCity(city, signal);

    // 2. 5일 예보 데이터 조회
    const forecastData = await getForecastByCoords(lat, lon, units, signal);

    // 3. 새 데이터를 캐시에 저장
    localStorage.setItem(cacheKey, JSON.stringify({
        data: forecastData,
        timestamp: now
    }));
    
    return forecastData;
}


// -------------------------------------------------------------------
// 3. 외부 export (모든 함수를 한 번에 내보냄)
// -------------------------------------------------------------------

export {
    getCoordsByCity,        // 도시명 -> 좌표
    fetchCurrentWeather,    // 현재 날씨 (좌표 기반)
    getForecastByCoords,    // 5일 예보 (좌표 기반) 👈 이 함수가 추가되었습니다.
    fetchForecast,           // 5일 예보 (도시명 및 캐시 기반)
    API_KEY
}