import http from "k6/http";
import { check, sleep } from "k6";
import { BASE_URL, getHeaders, THRESHOLDS } from "../lib/config.js";

export const options = {
  stages: [
    { duration: "2m", target: 150 }, 
    { duration: "5m", target: 150 }, 
    { duration: "2m", target: 20 },  
  ],
  thresholds: THRESHOLDS,
};

export function setup() {
  const testMeetings = [];
  const now = new Date();
  console.log(`[Setup] Headers: ${JSON.stringify(getHeaders())}`);
  
  /**
   * 수정 포인트: 날짜 범위를 테스트 시작 시간 기준으로 단축
   * scheduledAt: 현재로부터 2일 후
   * voteDeadlineAt: 현재로부터 1일 후
   */
  const scheduledDate = new Date(now.getTime() + (2 * 24 * 60 * 60 * 1000));
  const voteDeadlineDate = new Date(now.getTime() + (1 * 24 * 60 * 60 * 1000));

  console.log(`[Setup] 테스트 시작 (UTC): ${now.toISOString()}`);
  console.log(`[Setup] 모임 예정 (UTC): ${scheduledDate.toISOString()}`);
  console.log(`[Setup] 투표 마감 (UTC): ${voteDeadlineDate.toISOString()}`);

  for (let i = 0; i < 10; i++) {
    const payload = JSON.stringify({
      title: `판교역 테스트 모임 ${i + 1}`,
      scheduledAt: scheduledDate.toISOString(),
      locationAddress: "경기도 성남시 분당구 판교역로 160 (판교역)",
      locationLat: 37.394776,
      locationLng: 127.11116,
      targetHeadcount: 4,
      searchRadiusM: 1000,
      voteDeadlineAt: voteDeadlineDate.toISOString(),
      exceptMeat: true,
      exceptBar: true,
      swipeCount: 10,
      quickMeeting: true,
    });

    const res = http.post(`${BASE_URL}/api/v1/meetings`, payload, {
      headers: getHeaders(),
    });

    // 403 에러 발생 시 원인 파악을 위해 Body 로그를 더 자세히 찍도록 수정
    if (res.status !== 201) {
      console.warn(`[Setup] 실패 ${i}: Status=${res.status}, Body=${res.body || "Empty Body"}`);
    } else {
      const data = JSON.parse(res.body);
      testMeetings.push({
        meetingId: data.meetingId,
        inviteCode: data.inviteCode,
      });
      console.log(`[Setup] 성공 ${i}: inviteCode=${data.inviteCode}`);
    }
  }

  if (testMeetings.length === 0) {
    throw new Error("모임 생성 실패. 날짜 범위를 조정했음에도 403이 발생하면 계정 권한을 확인하세요.");
  }

  return { testMeetings };
}

export default function (data) {
  if (!data || !data.testMeetings || data.testMeetings.length === 0) return;

  const { testMeetings } = data;
  const meeting = testMeetings[Math.floor(Math.random() * testMeetings.length)];
  const rand = Math.random();

  if (rand < 0.4) {
    const res = http.post(
      `${BASE_URL}/api/v1/participate_meetings`,
      JSON.stringify({ inviteCode: meeting.inviteCode }),
      { headers: getHeaders() }
    );

    check(res, {
      "모임 참여 성공(200/409)": (r) => r.status === 200 || r.status === 409,
    });

    sleep(Math.random() * 2 + 1);
  } else {
    const res = http.get(`${BASE_URL}/api/v1/meetings/${meeting.meetingId}`, {
      headers: getHeaders(),
    });

    check(res, {
      "모임 상세 조회 성공(200)": (r) => r.status === 200,
    });

    sleep(Math.random() * 3 + 2);
  }
}

export function teardown(data) {
  console.log("테스트 종료");
}