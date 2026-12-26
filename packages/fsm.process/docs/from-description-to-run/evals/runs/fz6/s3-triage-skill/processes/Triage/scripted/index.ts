// The agent states' stand-ins: the fixed player (lib/standins.ts) plays scripted/standins.json. Written by Formalize.
import { play } from "../lib/standins.ts";
export const ReadRequest = play("ReadRequest");
export const ListAttention = play("ListAttention");
export const ReadIssue = play("ReadIssue");
export const StartEvaluation = play("StartEvaluation");
export const ReviewNotes = play("ReviewNotes");
export const ExploreCodebase = play("ExploreCodebase");
export const Recommend = play("Recommend");
export const VerifyClaim = play("VerifyClaim");
export const Grill = play("Grill");
export const HandToAgent = play("HandToAgent");
export const HandToHuman = play("HandToHuman");
export const PostTriageNotes = play("PostTriageNotes");
export const CloseIssue = play("CloseIssue");
export const KeepNeedsTriage = play("KeepNeedsTriage");
