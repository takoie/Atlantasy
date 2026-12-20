// Refresh the read-only example independently of the offline HTML build.
import { writeFile } from 'node:fs/promises'
const load=async path=>{
  const response=await fetch('https://fantasy.premierleague.com/api/'+path)
  if(!response.ok) throw Error('FPL '+response.status)
  return response.json()
}
const [boot,games]=await Promise.all([load('bootstrap-static/'),load('fixtures/')])
const data={
  updatedAt: Date.now(),
  teams:boot.teams.map(({id,code,name})=>({id,code,name})),
  events:boot.events.map(({id,is_current,is_next})=>({id,is_current,is_next})),
  fixtures:games.map(({id,event,team_h,team_a,kickoff_time,team_h_score,team_a_score,started,finished,finished_provisional})=>
    ({id,event,team_h,team_a,kickoff_time,team_h_score,team_a_score,started,finished,finished_provisional}))
}
await writeFile(new URL('./fixtures.json',import.meta.url), JSON.stringify(data))
console.log(data.fixtures.length,'fixtures', data.events.length,'rounds')
