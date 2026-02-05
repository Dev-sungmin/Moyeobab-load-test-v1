import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';
import { BASE_URL, TEST_MEMBER_ID, getHeaders, THRESHOLDS } from '../lib/config.js';

/**
 * 시나리오 2: 투표 제출 동시 집중 테스트
 * 
 * 상황: 투표 마감 5분 전, 아직 투표 안 한 사람들이
 *       동시에 제출
 */

const duplicateVotes = new Counter('duplicate_votes');

export const options = {
  stages: [
    { duration: '3m', target: 200 },
    { duration: '5m', target: 200 },
    { duration: '2m', target: 30 },
  ],
  thresholds: {
    ...THRESHOLDS,
    'duplicate_votes': ['count==0'],
  },
};

export function setup() {
  // 1. 모임 생성
  const meetingRes = http.post(
    `${BASE_URL}/api/v1/meetings?memberId=${TEST_MEMBER_ID}`,
    JSON.stringify({
      title: '투표 테스트 모임',
      scheduledAt: new Date(Date.now() + 3600000).toISOString(),
      locationAddress: '서울시 강남구',
      locationLat: 37.498095,
      locationLng: 127.02761,
      voteDeadlineAt: new Date(Date.now() + 1800000).toISOString(),
    }),
    { headers: getHeaders() }
  );
  
  if (meetingRes.status !== 201) {
    console.error('모임 생성 실패');
    return null;
  }
  
  const meetingData = JSON.parse(meetingRes.body);
  
  // 2. 투표 생성
  const voteRes = http.post(
    `${BASE_URL}/api/v1/meetings/${meetingData.meetingId}/votes?memberId=${TEST_MEMBER_ID}`,
    null,
    { headers: getHeaders() }
  );
  
  if (voteRes.status !== 200) {
    console.error('투표 생성 실패');
    return null;
  }
  
  const voteData = JSON.parse(voteRes.body);
  
  console.log(`Setup 완료: meetingId=${meetingData.meetingId}, voteId=${voteData.voteId}`);
  
  return {
    meetingId: meetingData.meetingId,
    voteId: voteData.voteId,
  };
}

export default function (data) {
  if (!data) return;
  
  const { meetingId, voteId } = data;
  
  const rand = Math.random();
  
  if (rand < 0.3) {
    // GET /candidates (30%)
    const res = http.get(
      `${BASE_URL}/api/v1/meetings/${meetingId}/votes/${voteId}/candidates?memberId=${TEST_MEMBER_ID}`,
      { headers: getHeaders() }
    );
    
    check(res, {
      '후보 조회 성공': (r) => r.status === 200,
      '응답시간 < 500ms': (r) => r.timings.duration < 500,
    });
    
    sleep(Math.random() * 5 + 3);
    
  } else if (rand < 0.7) {
    // POST /submissions (40%)
    
    // 후보 조회
    const candidatesRes = http.get(
      `${BASE_URL}/api/v1/meetings/${meetingId}/votes/${voteId}/candidates?memberId=${TEST_MEMBER_ID}`,
      { headers: getHeaders() }
    );
    
    if (candidatesRes.status !== 200) return;
    
    const candidates = JSON.parse(candidatesRes.body).candidates || [];
    const choices = ['LIKE', 'DISLIKE', 'NEUTRAL'];
    const items = candidates.map(c => ({
      candidateId: c.candidateId,
      choice: choices[Math.floor(Math.random() * 3)],
    }));
    
    sleep(Math.random() * 3 + 2);
    
    // 투표 제출
    const submitRes = http.post(
      `${BASE_URL}/api/v1/meetings/${meetingId}/votes/${voteId}/submissions?memberId=${TEST_MEMBER_ID}`,
      JSON.stringify({ items }),
      { headers: getHeaders() }
    );
    
    check(submitRes, {
      '투표 제출 성공': (r) => r.status === 200 || r.status === 409,
      '응답시간 < 500ms': (r) => r.timings.duration < 500,
    });
    
    if (submitRes.status === 409) {
      duplicateVotes.add(1);
    }
    
    sleep(Math.random() * 2 + 1);
    
  } else {
    // GET /status (30%)
    const res = http.get(
      `${BASE_URL}/api/v1/meetings/${meetingId}/votes/${voteId}/status?memberId=${TEST_MEMBER_ID}`,
      { headers: getHeaders() }
    );
    
    check(res, {
      '상태 조회 성공': (r) => r.status === 200,
      '응답시간 < 200ms': (r) => r.timings.duration < 200,
    });
    
    sleep(Math.random() * 3 + 2);
  }
}

export function teardown(data) {
  console.log('시나리오 2 완료');
}