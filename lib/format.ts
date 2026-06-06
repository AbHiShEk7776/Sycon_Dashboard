/**
 * Shared number formatting utility.
 * Safe against null, undefined, non-numeric strings, NaN.
 */

export const fmt = (val: any, digits = 2, suffix = ""): string => {
  const num = Number(val)
  if (val == null || val === "" || isNaN(num)) return "—"
  return `${num.toFixed(digits)}${suffix}`
}

export const fmtKw   = (v: any) => fmt(v, 2, " kW")
export const fmtKva  = (v: any) => fmt(v, 2, " kVA")
export const fmtKvar = (v: any) => fmt(v, 2, " kVAR")
export const fmtV    = (v: any) => fmt(v, 1, " V")
export const fmtA    = (v: any) => fmt(v, 3, " A")
export const fmtPF   = (v: any) => fmt(v, 4)
export const fmtHz   = (v: any) => fmt(v, 3, " Hz")
export const fmtPct  = (v: any) => fmt(v, 2, " %")
export const fmtKwh  = (v: any) => fmt(v, 2, " kWh")
