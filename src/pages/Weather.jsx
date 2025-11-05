// src/pages/Weather.jsx

import React, { useState, useEffect, useCallback, useRef } from 'react';
import WeatherCard from '../components/WeatherCard.jsx'; 
// service 파일에서 모든 필요한 API 함수를 import
import { fetchForecast, fetchCurrentWeather, getCoordsByCity, getForecastByCoords, API_KEY } from '../services/weather.js'; 

/**
 * 검색 디바운스 유틸리티 함수 (확장 과제)
 * func: 실행할 함수, delay: 지연 시간 (ms)
 */
function debounce(func, delay) {
    let timeoutId;
    return function(...args) {
        clearTimeout(timeoutId); // 이전 타이머 취소
        timeoutId = setTimeout(() => {
            func.apply(this, args);
        }, delay); // 300ms 지연 설정
    };
}

/**
 * 5일 예보 데이터를 표시하는 컴포넌트 (간략 버전)
 */
const ForecastDisplay = ({ data }) => {
    if (!data || !data.list) return null;
    
    // 예보 리스트 중 하루에 한 번 (8개 중 1개)씩 5일치 데이터만 필터링
    const forecastItems = data.list.filter((_, index) => index % 8 === 0).slice(0, 5); 

    return (
        <div style={forecastContainerStyle}>
            <h3>5일 간 3시간 간격 주요 예보</h3>
            <div style={forecastGridStyle}>
                {forecastItems.map((item, index) => (
                    <div key={index} style={forecastItemStyle}>
                        <p style={{ fontWeight: 'bold' }}>
                            {/* 예보 날짜/요일 표시 */}
                            {new Date(item.dt * 1000).toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit', weekday: 'short' })}
                        </p>
                        {/* 예보 온도 */}
                        <p>{item.main.temp.toFixed(1)}°C</p>
                        {/* 날씨 설명 */}
                        <p style={{ fontSize: '12px', color: '#555' }}>{item.weather[0].description}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

// ForecastDisplay 스타일
const forecastContainerStyle = {
    padding: '20px', 
    border: '1px solid #ccc', 
    borderRadius: '8px', 
    marginTop: '20px',
    backgroundColor: '#f9f9f9'
};

const forecastGridStyle = {
    display: 'flex', 
    justifyContent: 'space-around', 
    flexWrap: 'wrap'
};

const forecastItemStyle = {
    textAlign: 'center', 
    margin: '10px', 
    padding: '10px',
    border: '1px solid #eee',
    borderRadius: '5px',
    backgroundColor: '#fff',
    minWidth: '100px'
};

function Weather() {
    const [city, setCity] = useState('');
    const [data, setData] = useState(null); // 5일 예보 데이터
    const [currentData, setCurrentData] = useState(null); // 현재 날씨 데이터
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [units] = useState('metric');
    const abortControllerRef = useRef(null);
    
    // --------------------------------------------------------------------
    // 1. 공통 AbortController/타임아웃 로직 (API 호출의 안전성 확보)
    // --------------------------------------------------------------------

    const executeFetch = async (promiseCallback) => {
        setError(null);
        setLoading(true);
        setData(null);
        setCurrentData(null); 

        if (abortControllerRef.current) {
            abortControllerRef.current.abort();
        }
        const controller = new AbortController();
        abortControllerRef.current = controller;

        let timeoutId;

        try {
            // 타임아웃 패턴: 5초 후 요청 취소
            timeoutId = setTimeout(() => {
                controller.abort();
                setError({ message: '요청 시간이 초과되었습니다. 다시 시도해주세요.' });
            }, 5000); 

            await promiseCallback(controller.signal);

            clearTimeout(timeoutId);
            setError(null);

        } catch (err) {
            if (err.name !== 'AbortError' || err.message.includes('초과되었습니다')) {
                setError(err);
            }
        } finally {
            setLoading(false);
            abortControllerRef.current = null;
        }
    }


    // --------------------------------------------------------------------
    // 2. 도시명 검색 핸들러 (디바운스 사용)
    // --------------------------------------------------------------------

    // API 호출 및 AbortController/타임아웃 로직 포함
    const handleFetch = useCallback(async (searchCity) => {
        if (!searchCity.trim()) return;
        
        // executeFetch를 사용하여 실제 API 호출 로직 실행
        await executeFetch(async (signal) => {
            // 1. Geocoding으로 좌표 획득
            const { lat, lon } = await getCoordsByCity(searchCity, signal);

            // 2. 현재 날씨 데이터 조회 (WeatherCard용)
            const currentResult = await fetchCurrentWeather(lat, lon, units, signal);
            setCurrentData(currentResult);

            // 3. 5일 예보 데이터 조회 (ForecastDisplay용 - 로컬 캐시 포함)
            const forecastResult = await fetchForecast(searchCity, units, signal);
            setData(forecastResult); 
        });

    }, [units]);

    // 디바운스가 적용된 API 호출 함수 (검색 디바운스 확장 과제)
    const debouncedHandleFetch = useCallback(debounce(handleFetch, 300), [handleFetch]);

    // Input 이벤트 핸들러
    const handleInputChange = (e) => {
        const newCity = e.target.value;
        setCity(newCity);
        // 입력 시 디바운스된 함수 호출
        debouncedHandleFetch(newCity);
    };


    // --------------------------------------------------------------------
    // 3. GPS 좌표 기반 검색 핸들러
    // --------------------------------------------------------------------

    // 좌표(lat, lon)를 이용해 API를 호출하는 통합 함수 (내 위치 검색 시 사용)
    const handleFetchByCoords = useCallback(async (lat, lon) => {
        // executeFetch를 사용하여 실제 API 호출 로직 실행
        await executeFetch(async (signal) => {
            setCity(''); // 도시명 입력 필드 비움
            
            // 1. 현재 날씨 데이터 조회 (WeatherCard용)
            const currentResult = await fetchCurrentWeather(lat, lon, units, signal);
            setCurrentData(currentResult);

            // 2. 5일 예보 데이터 조회 (ForecastDisplay용)
            // GPS 검색은 캐시 키 생성이 복잡하므로, fetchForecast 대신 좌표 기반 함수 사용을 권장합니다.
            // fetchForecast 대신 weather.js에 정의된 getForecastByCoords를 직접 사용합니다.
            const forecastResult = await getForecastByCoords(lat, lon, units, signal);
            setData(forecastResult); 
        });
    }, [units]);
    
    // '내 위치' 버튼 클릭 시 실행될 함수
    const handleGPS = () => {
        setError(null);
        setLoading(true);

        // Geolocation 지원 여부 확인
        if (!navigator.geolocation) {
            setError(new Error('오류: 이 브라우저는 위치 정보(GPS)를 지원하지 않습니다.'));
            setLoading(false);
            return;
        }

        // 현재 위치 정보 요청
        navigator.geolocation.getCurrentPosition(
            // 성공 콜백: 좌표를 얻었을 때
            (pos) => {
                const { latitude, longitude } = pos.coords;
                handleFetchByCoords(latitude, longitude); 
            },
            // 실패 콜백: 권한 거부 또는 타임아웃
            (err) => {
                setLoading(false);
                if (err.code === err.PERMISSION_DENIED) {
                     setError(new Error('오류: 위치 정보 접근 권한이 거부되었습니다. 브라우저 설정을 확인해 주세요.'));
                } else {
                     setError(new Error(`오류: 위치 정보를 가져오는 데 실패했습니다. (${err.message})`));
                }
            },
            // 옵션: 높은 정확도 및 타임아웃 설정
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 } 
        );
    };
    
    // --------------------------------------------------------------------
    // 4. 컴포넌트 정리
    // --------------------------------------------------------------------

    // 컴포넌트 언마운트 시 AbortController 정리
    useEffect(() => {
        return () => {
            if (abortControllerRef.current) {
                abortControllerRef.current.abort();
            }
        };
    }, []);

    // --------------------------------------------------------------------
    // 5. JSX (UI)
    // --------------------------------------------------------------------

    return (
        <div style={{ padding: '20px' }}>
            <h1>OpenWeather 확장 과제</h1>
            <div style={{ color: 'blue', fontSize: '14px', marginBottom: '10px' }}>
                API Key 상태: {API_KEY && API_KEY.length > 5 ? `✅ 로드됨 (길이: ${API_KEY.length})` : '❌ 로드 실패 (키 없음)'}
            </div>
            <input 
                type="text" 
                placeholder="도시명 입력 (예: Seoul, KR)" 
                value={city}
                onChange={handleInputChange} 
                style={{ padding: '10px', fontSize: '16px', width: '300px', margin: '10px 0' }}
            />
            
            {/* 내 위치 버튼 추가 */}
            <button 
                onClick={handleGPS} // GPS 핸들러 연결
                disabled={loading} // 로딩 중 비활성화
                style={{ padding: '10px', fontSize: '16px', marginLeft: '10px' }}
            >
                📍 내 위치
            </button>

            {/* 접근성 강화: aria-busy 적용 (로딩/데이터 영역) */}
            <div 
                id="weather-display" 
                aria-busy={loading ? "true" : "false"} // 작업 진행 중임을 스크린 리더에게 알림
                style={{ minHeight: '100px' }}
            > 
                {loading && (
                    <p style={{ color: '#007bff' }} >날씨 정보를 불러오는 중입니다...</p>
                )}
                
                {/* 접근성 강화: role="alert" 적용 (에러 메시지) */}
                {error && (
                    <p role="alert" style={{ color: 'red', fontWeight: 'bold' }}>
                        오류: {error.message}
                    </p>
                )}
                
                {/* 1. 현재 날씨 카드 표시 */}
                {!loading && !error && currentData && (
                    <WeatherCard data={currentData} />
                )}

                {/* 2. 5일 예보 데이터 표시 */}
                {!loading && !error && data && (
                    <ForecastDisplay data={data} />
                )}

                {!loading && !error && !data && !currentData && city.trim() && (
                    <p>검색 결과가 없거나 유효하지 않은 도시명입니다.</p>
                )}

                {!loading && !error && !data && !currentData && !city.trim() && (
                    <p>도시명을 검색하거나 '내 위치'를 눌러 현재 날씨와 5일 예보를 확인하세요.</p>
                )}
            </div>
        </div>
    );
}

export default Weather;