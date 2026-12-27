package billing

const (
	CycleMonthly = "monthly"
	CycleAnnual  = "annual"

	MonthlyPriceCents = 799
	AnnualPriceCents  = 5999
	TrialDays         = 14
)

type plan struct {
	amountCents int
	months      int
	name        string
}

var plans = map[string]plan{
	CycleMonthly: {amountCents: MonthlyPriceCents, months: 1, name: "Aparta Pro · 1 mes"},
	CycleAnnual:  {amountCents: AnnualPriceCents, months: 12, name: "Aparta Pro · 1 año"},
}
