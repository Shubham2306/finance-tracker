type LoanProps = {
  principal: number;
  monthlyEmi: number;
  monthlyRate: number;
  startDate: string;
};

function generateAmortizationSchedule(loanProps: LoanProps) {
  const schedule = [];
  let balance = loanProps.principal;
  let date = new Date(loanProps.startDate);

  while (balance > 0 && schedule.length < 600) {
    const interest = balance * loanProps.monthlyRate;
    const principalPaid = Math.min(loanProps.monthlyEmi - interest, balance);

    balance -= principalPaid;

    schedule.push({
      date: new Date(date),
      interest,
      principal: principalPaid,
      balance: Math.max(balance, 0),
    });

    date.setMonth(date.getMonth() + 1);
  }

  return schedule;
}

export function emisPaidAsPerBank(principal: number): number {
  const schedule = generateAmortizationSchedule({
    principal: 8700000,
    monthlyEmi: 67000,
    monthlyRate: 8.5 / 1200,
    startDate: "2023-03-03",
  });
  const paid = schedule.filter((emi) => emi.balance > principal);
  return paid.length;
}
