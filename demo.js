import { fixture } from './booking.js'
import { record, release } from './quality.js'

const campaign = fixture()
for (const [version, effect] of [
  ['v1', undefined],
  ['v2', {outcome:'mismatch', observation:'Booking canceled before confirmation'}],
  ['v3', {outcome:'matched', observation:'Original booking still active'}]
]) {
  const base = {version, persona:1, status:'pass', reason:'Transcript looks correct'}
  record(campaign, [
    {...base, round:1, response:'I can check other dates.'},
    {...base, round:2, response:'Your original time is safe.', effect}
  ])
  const report = release(campaign, version)
  console.log(version, report.decision, report.score)
}
