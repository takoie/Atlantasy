import {expect, it} from "vitest";
import {formScores, formWindow} from "./formWindow";

const season = [8,9,10,11,12,13,14,15];
it("shows one round and zero before kickoff, without carrying forward last week's points", () => {
  expect(formWindow("live",16,[13,14,15],season,2)).toEqual([16]);
  expect(formScores([16],[{gw:15,cumNet:90}],0)).toEqual({form:[0],avg:0});
  expect(formScores([16],[],42.5)).toEqual({form:[42.5],avg:42.5});
});
it("uses the selected month's actual gameweeks, even across gaps", () => {
  const rounds = formWindow("month",15,[14,12,14],season,2);
  expect(rounds).toEqual([12,14]);
  expect(formScores(rounds,[{gw:11,cumNet:470},{gw:12,cumNet:525},{gw:13,cumNet:535},{gw:14,cumNet:600}]))
    .toEqual({form:[55,65],avg:60});
  expect(formScores(rounds,[],undefined,[{gw:14,average:32.5}])).toEqual({form:[undefined,32.5],avg:32.5});
  expect(formWindow("month",15,[],season,0)).toEqual([]);
});
it("starts the season view with the latest six, and supports paging", () => {
  expect(formWindow("season",15,[],season,0)).toEqual([10,11,12,13,14,15]);
  expect(formWindow("season",15,[],season,1)).toEqual([9,10,11,12,13,14]);
  expect(formWindow("season",2,[],[1,2],0)).toEqual([1,2]);
});
