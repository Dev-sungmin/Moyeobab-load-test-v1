// Base URL (dev 환경 고정)
export const BASE_URL = "https://api.dev.moyeobab.com";

// 테스트용 Access Token (테스트 전에 갱신 필요, 15분 만료)
export const TEST_ACCESS_TOKEN = "eyJhbGciOiJIUzUxMiJ9.eyJzdWIiOiIxOCIsImlzcyI6Im1hdGNoaW1iYW4iLCJpYXQiOjE3NzAyODE2ODQsImV4cCI6MTc3MDI4MjU4NCwic3RhdHVzIjoiQUNUSVZFIiwic2lkIjoiYjFjYmI5YTYtMDQ4Yi00MjQ2LWIzNDMtYWEwODI4NWY4ODU0In0.WLK4r8EV8g1Evf0jnwzPjkQrHU3wakLzmSVlgSvbgWbqbcMfiJzxJuDkhqozxibHPPVOVBK1hsjoEvy7nHCt2Q";

// 테스트용 CSRF Token (아무 값이나 고정으로 사용)
export const TEST_CSRF_TOKEN = "test-csrf-token-for-load-test";

// 공통 헤더
export function getHeaders() {
  return {
    "Content-Type": "application/json",
    "Cookie": `access_token=${TEST_ACCESS_TOKEN}; csrf_token=${TEST_CSRF_TOKEN}`,
    "X-CSRF-Token": TEST_CSRF_TOKEN,
  };
}

// 공통 임계값
export const THRESHOLDS = {
  http_req_duration: ["p(95)<500"],
  http_req_failed: ["rate<0.01"],
};