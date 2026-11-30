const n = value => Math.max(0, Number(value) || 0);

export function referenceFee(propertyType, base) {
  if (propertyType === 'other') return { rate: 0.9, limit: 0, desc: '주택·오피스텔 외: 0.9% 이내' };
  if (propertyType === 'officetel') return { rate: 0.4, limit: 0, desc: '전용 85㎡ 이하 및 법정 설비 요건 충족 오피스텔 임대차: 0.4%' };
  if (propertyType === 'officetel-other') return { rate: 0.9, limit: 0, desc: '요건 외 오피스텔: 0.9% 이내' };
  if (base < 50000000) return { rate: 0.5, limit: 200000, desc: '5천만 원 미만: 0.5%, 한도 20만 원' };
  if (base < 100000000) return { rate: 0.4, limit: 300000, desc: '5천만~1억 원 미만: 0.4%, 한도 30만 원' };
  if (base < 600000000) return { rate: 0.3, limit: 0, desc: '1억~6억 원 미만: 0.3%' };
  if (base < 1200000000) return { rate: 0.4, limit: 0, desc: '6억~12억 원 미만: 0.4%' };
  if (base < 1500000000) return { rate: 0.5, limit: 0, desc: '12억~15억 원 미만: 0.5%' };
  return { rate: 0.6, limit: 0, desc: '15억 원 이상: 0.6%' };
}

export function feeMath(state) {
  const deposit = n(state.deposit);
  const rent = state.transaction === 'jeonse' ? 0 : n(state.rent);
  let basis = deposit + rent * 100;
  let conversion = '보증금 + 월세 × 100';
  if (state.transaction === 'monthly' && basis < 50000000) {
    basis = deposit + rent * 70;
    conversion = '보증금 + 월세 × 70 (산정 합계가 5천만 원 미만)';
  }
  const ref = referenceFee(state.propertyType, basis);
  const capRate = n(state.capRate);
  const capCalc = basis * capRate / 100;
  const limit = state.capLimit === undefined ? ref.limit : n(state.capLimit);
  const capAmount = limit > 0 ? Math.min(capCalc, limit) : capCalc;
  const agreed = state.mode === 'amount' ? n(state.agreedAmount) : basis * n(state.agreedRate) / 100;
  const vat = agreed * 0.1;
  return {
    basis, conversion, ref, capRate, capCalc, capAmount, agreed, vat,
    total: agreed + vat,
    above: agreed > capAmount + 0.5,
    rateAbove: state.mode === 'rate' && n(state.agreedRate) > capRate + 0.00001
  };
}
