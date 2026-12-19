# Design: Fuel entry at the pump

**Date:** 2026-12-19  
**Status:** Awaiting approval  
**Size:** Small change

## Intent and why

When logging a fill at the pump, the driver usually knows the amount paid and the price per litre (or per kWh), not the litres. The add-fill panel today asks for total and litres, then derives the price. This change lets the driver type the two numbers they have, while the app still stores litres so history, dashboard, and statistics keep working.

## Goals

- The fuel form opens in pump mode: **Totale (€)** and **Prezzo al litro** (or **Prezzo al kWh** for electric).
- Litres (or kWh) are calculated as total ÷ price, shown read-only, and saved.
- One control, **Usa i litri**, switches to the current pair: total and litres, with price derived as today.
- Switching keeps the total and carries the calculated litres across so they can be corrected.
- Electric uses the same pattern with kWh.
- Prices accept three decimals. Litres and kWh are stored to two decimals.

## Non-goals

- Reworking the rest of the add-expense panel: type picker, fuel type, odometer, full tank, station, notes.
- Maintenance and other expense types.
- Storing the typed price on the expense.
- Changing the save API, schema, history, dashboard, or statistics.
- The landing page and shared-car invite work discussed in the same conversation.

## Anti-goals

- Making the calculated litres field editable (that would become “any two of three”).
- Asking for all three of total, litres, and price at once.

## Constraints

- Fuel saves still require litres (or kWh) and odometer.
- Consumption is litres between full tanks, so litres must still be written on save.
- Existing expenses stay valid: they already have litres and total.
- UI copy stays Italian.

## Approaches

1. **Calculate in the add-fill panel, keep today’s save.** The panel computes litres and still sends litres and total. History, dashboard, and statistics stay unchanged. Price stays derived from total ÷ litres. A rounded litre figure can occasionally show €/L off by 0,001.
2. **Also store the typed price.** Same panel, plus a new price field, schema change, and updates wherever a fill is saved or shown.
3. **Let the server accept either pair.** The panel could send total + price or total + litres. Extra API surface for a single writer.

**Picked: 1.** The app already stores litres and total, and every screen already reads those. Storing price or widening the API adds moving parts this change does not need. The rare 0,001 display drift is the cost of keeping that model.

## Behaviour

Default mode is pump mode.

```
Tipo carburante   [Benzina] [Diesel] [GPL] …

Totale (€)              Prezzo al litro
[ 50,00          ]      [ 1,789         ]

Litri  27,95 L     ·  calcolato

[ Usa i litri ]

Contachilometri (km)
…
```

- Pump mode: required inputs are total, price per litre (or kWh), and odometer. Litres = total ÷ price, rounded to two decimals. Save is blocked if price is missing or not positive.
- Litres mode: same as today — total, litres, odometer; price is shown once both total and litres are filled.
- **Usa i litri** / switch back: keep total; copy calculated litres into the litres field when leaving pump mode; copy derived price into the price field when returning to pump mode, if both total and litres are present.
- Closing the panel resets to pump mode.
- Electric labels: **kWh**, **Prezzo al kWh**.

## How they decided

- Start with this fuel-entry change, ahead of the landing page and shared-car invite.
- Pump mode by default, with a switch to litres.
- Only the fuel numbers; the rest of the add-expense panel stays.
- Calculate in the panel and keep today’s save.

## Left to the builder

- Exact control styling for the mode switch, matching the existing panel.
- Where the shared litre/price calculation lives (`lib/utils.ts` is the project home for utilities).
- Test coverage for pump-mode save, litres-mode save, mode switch, and electric labels.
- Input parsing for comma or dot decimals, consistent with the current number fields.
