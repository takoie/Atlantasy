use serde::{Deserialize, Serialize};
use std::time::Duration;

#[derive(Deserialize, Serialize)]
struct Team {
    id: u32,
    code: u32,
    name: String,
}

#[derive(Deserialize, Serialize)]
struct Round {
    id: u32,
    is_current: bool,
    is_next: bool,
}

#[derive(Deserialize)]
struct Season {
    teams: Vec<Team>,
    events: Vec<Round>,
}

#[derive(Deserialize, Serialize)]
struct Fixture {
    id: u32,
    event: Option<u32>,
    team_h: u32,
    team_a: u32,
    kickoff_time: Option<String>,
    team_h_score: Option<u32>,
    team_a_score: Option<u32>,
    started: Option<bool>,
    finished: bool,
    finished_provisional: bool,
}

#[derive(Serialize)]
pub struct Schedule {
    teams: Vec<Team>,
    events: Vec<Round>,
    fixtures: Vec<Fixture>,
}

async fn read<T: serde::de::DeserializeOwned>(
    client: &reqwest::Client,
    path: &str,
) -> Result<T, String> {
    let bytes = client
        .get(format!("https://fantasy.premierleague.com/api/{path}/"))
        .send()
        .await
        .and_then(reqwest::Response::error_for_status)
        .map_err(|err| err.to_string())?
        .bytes()
        .await
        .map_err(|err| err.to_string())?;
    serde_json::from_slice(&bytes).map_err(|err| err.to_string())
}

// Only expose the schedule, never arbitrary URLs or the full FPL player database.
#[tauri::command]
pub async fn get_fixtures() -> Result<Schedule, String> {
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Atlantasy Desktop FPL Client")
        .timeout(Duration::from_secs(12))
        .build()
        .map_err(|err| err.to_string())?;
    let season: Season = read(&client, "bootstrap-static").await?;
    let fixtures = read(&client, "fixtures").await?;
    Ok(Schedule {
        teams: season.teams,
        events: season.events,
        fixtures,
    })
}

#[cfg(test)]
mod tests {
    #[test]
    #[ignore = "Requires the public FPL API"]
    fn reads_fpl_schedule() {
        let schedule = tauri::async_runtime::block_on(super::get_fixtures()).unwrap();
        assert!(!schedule.events.is_empty());
        assert!(!schedule.fixtures.is_empty());
        assert!(schedule.fixtures.iter().all(|game| {
            [game.team_h, game.team_a].iter().all(|id| schedule.teams.iter().any(|team| team.id == *id))
        }));
    }
}
