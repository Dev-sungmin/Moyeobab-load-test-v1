import http from 'k6/http';
import { check, sleep } from 'k6';
import { BASE_URL, TEST_MEMBER_ID, getHeaders, THRESHOLDS } from '../lib/config.js';

/**
 * 시나리오 3: 결과 조회 폭주 테스트
 * 
 * 상황: 투표 마감 후 모든 참여자가 동시에 결과 화면 진입
 * 
 * 주의: 이 시나리오는 COUNTED 상태의 투표가 필요함.
 *       setup()에서 투표 생성 → 제출 → 집계 완료까지 진행하거나,
 *       미리 COUNTED 상태 데이터를 준비해야 함.
 */

export const options = {
  stages: [
    { duration: '2m', target: 250 },
    { duration: '3m', target: 250 },
    { duration: '2m', target: 50 },
  ],
  thresholds: {
    ...THRESHOLDS,
    'http_req_duration{name:results}': ['p(95)<300'],
  },
};

export function setup() {
  // COUNTED 상태의 투표 데이터가 필요
  // 실제 테스트 전에 DB에서 확인하거나 미리 준비
  
  // 예시: 기존에 생성된 COUNTED 상태 투표 사용
  // 실제 값으로 교체 필요
  const testData = {
    meetingId: 1,  // 실제 meetingId로 교체
    voteId: 1,     // 실제 voteId로 교체
  };
  
  // 상태 확인
  const statusRes = http.get(
    `${BASE_URL}/api/v1/meetings/${testData.meetingId}/votes/${testData.voteId}/status?memberId=${TEST_MEMBER_ID}`,
    { headers: getHeaders() }
  );
  
  if (statusRes.status === 200) {
    const status = JSON.parse(statusRes.body).voteStatus;
    console.log(`Setup 완료: voteStatus=${status}`);
    
    if (status !== 'COUNTED') {
      console.warn('주의: 투표가 COUNTED 상태가 아님. 결과 조회가 실패할 수 있음.');
    }
  }
  
  return testData;
}

export default function (data) {
  if (!data) return;
  
  const { meetingId, voteId } = data;
  
  const rand = Math.random();
  
  if (rand < 0.4) {
    // GET /status (40%)
    const res = http.get(
      `${BASE_URL}/api/v1/meetings/${meetingId}/votes/${voteId}/status?memberId=${TEST_MEMBER_ID}`,
      { headers: getHeaders(), tags: { name: 'status' } }
    );
    
    check(res, {
      '상태 조회 성공': (r) => r.status === 200,
    });
    
    sleep(Math.random() * 2 + 1);
    
  } else if (rand < 0.8) {
    // GET /results (40%)
    const res = http.get(
      `${BASE_URL}/api/v1/meetings/${meetingId}/votes/${voteId}/results?memberId=${TEST_MEMBER_ID}`,
      { headers: getHeaders(), tags: { name: 'results' } }
    );
    
    check(res, {
      '결과 조회 성공': (r) => r.status === 200,
      '응답시간 < 300ms': (r) => r.timings.duration < 300,
    });
    
    sleep(Math.random() * 5 + 3);
    
  } else {
    // GET /final-selection (20%)
    const res = http.get(
      `${BASE_URL}/api/v1/meetings/${meetingId}/final-selection?memberId=${TEST_MEMBER_ID}`,
      { headers: getHeaders(), tags: { name: 'final-selection' } }
    );
    
    check(res, {
      '최종 선택 조회': (r) => r.status === 200 || r.status === 404,
    });
    
    sleep(Math.random() * 3 + 2);
  }
}

export function teardown(data) {
  console.log('시나리오 3 완료');
}