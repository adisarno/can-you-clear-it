# Can You Clear It?

**Six auctions. Seven Italian bidding zones. 600 points.**

Can you meet demand in every zone without overloading a transmission line or leaving an accepted block at a loss? Pick the power plants that run for an hour, then compare your dispatch with the best solution the market simulator found.

**[Play Can You Clear It? →](https://adisarno.github.io/can-you-clear-it/)**

Play directly in your browser. No installation or account required.

## How to play

1. **Choose blocks.** Check each offer's price, power profile and minimum acceptance ratio (MAR). Simple offers can supply the remaining demand.
2. **Clear the market.** The engine determines how much each selected block supplies, how much divisible supply is needed and where electricity flows.
3. **Inspect the four quarters.** Look for congested lines, compare zonal prices and check each block's margin. If a selection fails, the game explains the conflict.
4. **Try again.** Aim for the highest social welfare, calculated as the value of demand served minus the offered cost of accepted supply.

Each auction awards up to 100 points. The score is the percentage of the best valid welfare, rounded down. Retries preserve the highest score. Revealing the best dispatch lets the player advance without earning extra points.

## Why a cheap block can be tricky

A block offering 40, 50, 60 and 70 MW across the hour with a 60% MAR must supply at least 24, 30, 36 and 42 MW if selected. The same acceptance fraction applies to all four quarters. A block that helps meet peak demand can therefore create a surplus earlier in the hour.

Every zone must balance in each quarter, and flows must stay within line limits. Each accepted block must cover its offered cost **over the whole hour**. A loss in one quarter can be offset by gains in another.

An asterisk on the map marks a range of prices compatible with the same dispatch. **Prices, flows & orders** shows the prices used to calculate margins. Changing those prices within a jointly valid set can change individual margins while leaving total welfare unchanged.

## About the engine

The game uses outcomes computed offline by an independent Italian day-ahead market simulator. All six auctions use synthetic offers, demand and transmission limits on a simplified domestic network. The **About the Engine** panel describes the simulator's broader capabilities and reports a separate historical benchmark against GME results.

This repository contains the browser game and its precomputed outcomes. The solver and historical market inputs are kept separate. The project is independent of the market operator.

## Player count and privacy

The hosted game uses [GoatCounter](https://www.goatcounter.com/help/privacy) for visits, LinkedIn referrals, attempts per auction, completions and perfect scores. A first play is recorded when someone tries **Clear market**, even if the selection fails. Opening the page alone does not count as playing. Once public counts are available, the homepage displays the estimate from 100 players onward.

A local flag avoids counting the same browser again across visits. Different devices, cleared storage and blocked requests can affect the estimate. GoatCounter receives connection data, submitted block selections, result categories, game actions and first-completion score bands. The game sends no player ID or clipboard contents. It works offline after loading and remains playable when analytics is blocked.

## Credits

- Regional boundaries © ISTAT via [geojson-italy](https://github.com/guglielmo/geojson-italy), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified, projected and grouped into illustrative zones.
- Space Grotesk by the Space Grotesk Project Authors, bundled under the SIL Open Font License in OFL.txt.
