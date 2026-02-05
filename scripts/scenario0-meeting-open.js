import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, getHeaders, THRESHOLDS } from "../lib/config.js";

export const options = {
  stages: [
    { duration: "5m", target: 3000 },
  ],
  thresholds: THRESHOLDS,
};

export default function () {
  const now = new Date();
  const scheduledDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  const voteDeadlineDate = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);

  const payload = JSON.stringify({
    title: `부하테스트 모임 ${__VU}-${__ITER}`,
    scheduledAt: scheduledDate.toISOString(),
    locationAddress: "경기도 성남시 분당구 판교역로 160 (판교역)",
    locationLat: 37.394776,
    locationLng: 127.11116,
    targetHeadcount: 4,
    searchRadiusM: 500,
    voteDeadlineAt: voteDeadlineDate.toISOString(),
    exceptMeat: false,
    exceptBar: false,
    swipeCount: 5,
    quickMeeting: true,
  });

  const res = http.post(`${BASE_URL}/api/v1/meetings`, payload, {
    headers: getHeaders(),
  });

  // 💡 최적화: 3,000 VU에서 모든 성공 로그를 찍으면 성능에 영향을 줍니다.
  // 실패(status가 201이 아님)한 경우만 로그를 남기도록 개선합니다.
  if (res.status !== 201) {
    console.warn(`[실패] VU=${__VU}, Status=${res.status}, Error=${res.body}`);
  }

  check(res, {
    "모임 생성 성공 (201)": (r) => r.status === 201,
    "응답시간 < 500ms": (r) => r.timings.duration < 500,
  });

  // 💡 생각할 시간(Think Time) 부여
  sleep(Math.random() * 2 + 1);
}