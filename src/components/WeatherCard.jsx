// src/components/WeatherCard.jsx

import React from 'react';

// OpenWeather API 응답에서 날씨 아이콘 URL을 생성하는 함수
const iconUrl = (iconId) => 
    `https://openweathermap.org/img/wn/${iconId}@2x.png`;

/**
 * WeatherCard 컴포넌트: 현재 날씨 정보를 표시
 * @param {object} data - OpenWeather API의 현재 날씨 응답 데이터
 */
function WeatherCard({ data }) {
    if (!data) return null;

    const { 
        name, 
        main, 
        weather, 
        wind, 
        sys,
        timezone 
    } = data;
    
    // 날씨 설명, 아이콘 ID
    const description = weather[0]?.description || '맑음';
    const iconId = weather[0]?.icon || '01d';

    // 시간 포맷팅: API 응답의 UTC 시간(dt)과 타임존 오프셋을 활용하여 현지 시간으로 변환
    const formatTime = (dt, tz) => {
        // dt: UTC timestamp (초), tz: Timezone offset (초)
        const utcDate = new Date(dt * 1000);
        // 현지 시간은 UTC + Timezone offset (밀리초 단위로 변환 후 더함)
        const localTime = new Date(utcDate.getTime() + tz * 1000); 
        return localTime.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    };

    const sunriseTime = formatTime(sys.sunrise, timezone);
    const sunsetTime = formatTime(sys.sunset, timezone);

    return (
        <div style={cardStyle}>
            <div style={headerStyle}>
                {/* 도시명, 국가 코드 표시 */}
                <span style={cityStyle}>{name}</span>
                <span style={countryStyle}>({sys.country})</span>
            </div>
            
            <div style={mainInfoStyle}>
                {/* 날씨 아이콘 */}
                <img src={iconUrl(iconId)} alt={description} style={iconStyle} />
                {/* 현재 온도 */}
                <span style={tempStyle}>{main.temp.toFixed(1)}°C</span>
            </div>

            <div style={descriptionStyle}>
                {description} (체감: {main.feels_like.toFixed(1)}°C)
            </div>

            <div style={detailStyle}>
                <p>최고/최저: {main.temp_max.toFixed(1)}°C / {main.temp_min.toFixed(1)}°C</p>
                <p>습도: {main.humidity}% | 풍속: {wind.speed} m/s</p>
                <p>일출: {sunriseTime} | 일몰: {sunsetTime}</p>
            </div>
        </div>
    );
}

// 간단한 스타일 정의 (인라인 스타일)
const cardStyle = {
    border: '1px solid #ddd',
    borderRadius: '10px',
    padding: '20px',
    margin: '20px auto',
    maxWidth: '400px',
    boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
    backgroundColor: '#fff',
};

const headerStyle = {
    display: 'flex',
    alignItems: 'baseline',
    marginBottom: '10px',
};

const cityStyle = {
    fontSize: '24px',
    fontWeight: 'bold',
    marginRight: '5px',
};

const countryStyle = {
    fontSize: '16px',
    color: '#666',
};

const mainInfoStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '10px',
};

const iconStyle = {
    width: '80px',
    height: '80px',
};

const tempStyle = {
    fontSize: '48px',
    fontWeight: 'lighter',
    marginLeft: '10px',
};

const descriptionStyle = {
    textAlign: 'center',
    marginBottom: '15px',
    fontSize: '18px',
    color: '#333',
};

const detailStyle = {
    fontSize: '14px',
    color: '#555',
    borderTop: '1px dashed #eee',
    paddingTop: '10px',
    lineHeight: '1.5',
};

export default WeatherCard;