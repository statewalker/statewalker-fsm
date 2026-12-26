var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// process:scripted/index.ts
var scripted_exports = {};
__export(scripted_exports, {
  AnalyseFurther: () => AnalyseFurther,
  ApplyChange: () => ApplyChange,
  AskRound: () => AskRound,
  AssessShape: () => AssessShape,
  CheckCurrentBehaviour: () => CheckCurrentBehaviour,
  CheckDetails: () => CheckDetails,
  CheckDiff: () => CheckDiff,
  CheckLabelMapping: () => CheckLabelMapping,
  CheckMove: () => CheckMove,
  CheckPriorRejection: () => CheckPriorRejection,
  CheckRedundancy: () => CheckRedundancy,
  CloseItem: () => CloseItem,
  CollectAttention: () => CollectAttention,
  CollectReady: () => CollectReady,
  DecideGrilling: () => DecideGrilling,
  DraftChange: () => DraftChange,
  ExplainRejection: () => ExplainRejection,
  ExploreCodebase: () => ExploreCodebase,
  GiveRecommendation: () => GiveRecommendation,
  InterpretRequest: () => InterpretRequest,
  KeepNamedRole: () => KeepNamedRole,
  LoadSkills: () => LoadSkills,
  NoteProgress: () => NoteProgress,
  PickCheck: () => PickCheck,
  PickOutcome: () => PickOutcome,
  PlanChange: () => PlanChange,
  PointToImplementation: () => PointToImplementation,
  PostComment: () => PostComment,
  PresentUpdatedPicture: () => PresentUpdatedPicture,
  ReadItem: () => ReadItem,
  ReadPriorNotes: () => ReadPriorNotes,
  RecordDecisions: () => RecordDecisions,
  RecordRejection: () => RecordRejection,
  ReportAnalysisFailure: () => ReportAnalysisFailure,
  ReportApplyFailure: () => ReportApplyFailure,
  ReportCheckFailure: () => ReportCheckFailure,
  ReportGatherFailure: () => ReportGatherFailure,
  ReportGrilling: () => ReportGrilling,
  ReportGrillingFailure: () => ReportGrillingFailure,
  ReportListFailure: () => ReportListFailure,
  ReportResult: () => ReportResult,
  ReportStop: () => ReportStop,
  ReproduceBug: () => ReproduceBug,
  ResolveItem: () => ResolveItem,
  SetLabels: () => SetLabels,
  SetNeedsTriage: () => SetNeedsTriage,
  ShowReady: () => ShowReady,
  TellNotUnderstood: () => TellNotUnderstood,
  TellNothingFound: () => TellNothingFound,
  TellOverrideFailure: () => TellOverrideFailure,
  WriteAgentBrief: () => WriteAgentBrief,
  WriteHumanBrief: () => WriteHumanBrief,
  WriteTriageNotes: () => WriteTriageNotes
});

// process:scripted/standins.json
var standins_default = {
  CheckLabelMapping: [
    {
      when: {
        labelMapping: {
          absent: true
        }
      },
      outputs: {
        event: "mappingMissing"
      }
    },
    {
      outputs: {
        event: "mappingPresent"
      }
    }
  ],
  InterpretRequest: [
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#92\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#92",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#91\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#91",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "needs my attention"
        }
      },
      outputs: {
        event: "attentionAsked",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "ready for agents"
        }
      },
      outputs: {
        event: "readyAsked",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #80 to needs-triage\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#80",
        targetState: "needs-triage",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #80 to needs-info\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#80",
        targetState: "needs-info",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #80 to ready-for-agent\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#80",
        targetState: "ready-for-agent",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #80 to ready-for-human\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#80",
        targetState: "ready-for-human",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #80 to wontfix\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#80",
        targetState: "wontfix",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #81 to wontfix\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#81",
        targetState: "wontfix",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #81 to ready-for-agent\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#81",
        targetState: "ready-for-agent",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #82 to ready-for-agent\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#82",
        targetState: "ready-for-agent",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #82 to ready-for-human\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#82",
        targetState: "ready-for-human",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #83 to ready-for-agent\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#83",
        targetState: "ready-for-agent",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #84 to needs-triage\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#84",
        targetState: "needs-triage",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #85 to needs-info\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#85",
        targetState: "needs-info",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #87 to ready-for-human\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#87",
        targetState: "ready-for-human",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #87 to wontfix\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#87",
        targetState: "wontfix",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #88 to ready-for-agent\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#88",
        targetState: "ready-for-agent",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #89 to wontfix\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#89",
        targetState: "wontfix",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "[Mm]ove #404 to ready-for-agent\\b"
        }
      },
      outputs: {
        event: "moveAsked",
        reference: "#404",
        targetState: "ready-for-agent",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#42\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#42",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#43\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#43",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#44\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#44",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#45\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#45",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#46\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#46",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#47\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#47",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#48\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#48",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#49\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#49",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#50\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#50",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#51\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#51",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#52\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#52",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#53\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#53",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#54\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#54",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#55\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#55",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#56\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#56",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#57\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#57",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#58\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#58",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#60\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#60",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#61\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#61",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#62\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#62",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#64\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#64",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#65\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#65",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#66\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#66",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#67\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#67",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#68\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#68",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#69\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#69",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#70\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#70",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#71\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#71",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#72\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#72",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#74\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#74",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#75\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#75",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#76\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#76",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#78\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#78",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      when: {
        request: {
          matches: "^(?!.*\\b[Mm]ove\\b).*#404\\b"
        }
      },
      outputs: {
        event: "itemNamed",
        reference: "#404",
        maintainerWords: "{{inputs.request}}"
      }
    },
    {
      outputs: {
        event: "notUnderstood",
        maintainerWords: "{{inputs.request}}"
      }
    }
  ],
  ResolveItem: [
    {
      when: {
        tracker: {
          matches: "/unreachable$"
        }
      },
      outputs: {
        event: "toolFailed",
        failure: "The issue tracker {{inputs.tracker}} could not be read. Nothing was changed."
      }
    },
    {
      when: {
        reference: "#42",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 42,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#43",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 43,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#44",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 44,
          kind: "PR"
        }
      }
    },
    {
      when: {
        reference: "#45",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 45,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#46",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 46,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#47",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 47,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#48",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 48,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#49",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 49,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#50",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 50,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#51",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 51,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#52",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 52,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#53",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 53,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#54",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 54,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#55",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 55,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#56",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 56,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#57",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 57,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#58",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 58,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#60",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 60,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#61",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 61,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#62",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 62,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#64",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 64,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#65",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 65,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#66",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 66,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#67",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 67,
          kind: "PR"
        }
      }
    },
    {
      when: {
        reference: "#68",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 68,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#69",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 69,
          kind: "PR"
        }
      }
    },
    {
      when: {
        reference: "#70",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 70,
          kind: "PR"
        }
      }
    },
    {
      when: {
        reference: "#71",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 71,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#72",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 72,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#74",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 74,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#75",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 75,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#76",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 76,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#78",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 78,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#80",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 80,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#81",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 81,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#82",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 82,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#83",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 83,
          kind: "PR"
        }
      }
    },
    {
      when: {
        reference: "#84",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 84,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#85",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 85,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#87",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 87,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#88",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 88,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#89",
        wanted: "move"
      },
      outputs: {
        event: "foundToMove",
        item: {
          number: 89,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#91",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 91,
          kind: "issue"
        }
      }
    },
    {
      when: {
        reference: "#92",
        wanted: "triage"
      },
      outputs: {
        event: "foundToTriage",
        item: {
          number: 92,
          kind: "issue"
        }
      }
    },
    {
      outputs: {
        event: "notFound"
      }
    }
  ],
  ReportStop: [
    {
      when: {
        stopReason: "mappingMissing"
      },
      outputs: {
        event: "told",
        stopMessage: "The label mapping is missing. Run /setup-matt-pocock-skills, then invoke /triage again."
      }
    },
    {
      when: {
        stopReason: "notUnderstood"
      },
      outputs: {
        event: "told",
        stopMessage: 'I could not understand the request "{{inputs.request}}". Nothing was changed.'
      }
    },
    {
      when: {
        stopReason: "itemNotFound"
      },
      outputs: {
        event: "told",
        stopMessage: "The tracker has no issue or PR {{inputs.reference}}. Nothing was changed."
      }
    },
    {
      when: {
        stopReason: "trackerUnreadable"
      },
      outputs: {
        event: "told",
        stopMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  CollectAttention: [
    {
      when: {
        tracker: {
          matches: "/unlistable$"
        }
      },
      outputs: {
        event: "failed",
        failure: "The query of the issue tracker {{inputs.tracker}} failed. Nothing was changed."
      }
    },
    {
      when: {
        tracker: {
          matches: "/quiet$"
        }
      },
      outputs: {
        event: "empty",
        attentionList: {
          unlabeled: [],
          needsTriage: [],
          needsInfoReplied: []
        }
      }
    },
    {
      when: {
        trackerConfig: {
          prsInScope: false
        }
      },
      outputs: {
        event: "found",
        attentionList: {
          unlabeled: [
            {
              number: 42,
              kind: "issue",
              summary: "Import stops at an empty line",
              since: "2026-01-10"
            },
            {
              number: 43,
              kind: "issue",
              summary: "Export notes as CSV",
              since: "2026-01-12"
            }
          ],
          needsTriage: [
            {
              number: 47,
              kind: "issue",
              summary: "Import is slow",
              since: "2026-01-08"
            }
          ],
          needsInfoReplied: [
            {
              number: 46,
              kind: "issue",
              summary: "Import loses lines",
              since: "2026-01-05"
            }
          ]
        }
      }
    },
    {
      outputs: {
        event: "found",
        attentionList: {
          unlabeled: [
            {
              number: 42,
              kind: "issue",
              summary: "Import stops at an empty line",
              since: "2026-01-10"
            },
            {
              number: 43,
              kind: "issue",
              summary: "Export notes as CSV",
              since: "2026-01-12"
            }
          ],
          needsTriage: [
            {
              number: 47,
              kind: "issue",
              summary: "Import is slow",
              since: "2026-01-08"
            },
            {
              number: 44,
              kind: "PR",
              summary: "Add a dark theme",
              since: "2026-01-15"
            }
          ],
          needsInfoReplied: [
            {
              number: 46,
              kind: "issue",
              summary: "Import loses lines",
              since: "2026-01-05"
            }
          ]
        }
      }
    }
  ],
  TellNothingFound: [
    {
      outputs: {
        event: "listDone",
        listMessage: "Nothing needs your attention: 0 unlabeled, 0 needs-triage, 0 needs-info with a reply."
      }
    }
  ],
  TellNotUnderstood: [
    {
      outputs: {
        event: "listDone",
        listMessage: "I could not find your pick in the list. Nothing was changed; invoke /triage again to choose."
      }
    }
  ],
  CollectReady: [
    {
      when: {
        tracker: {
          matches: "/unlistable$"
        }
      },
      outputs: {
        event: "failed",
        failure: "The query of the issue tracker {{inputs.tracker}} failed. Nothing was changed."
      }
    },
    {
      when: {
        tracker: {
          matches: "/quiet$"
        }
      },
      outputs: {
        event: "collected",
        readyList: []
      }
    },
    {
      outputs: {
        event: "collected",
        readyList: [
          {
            number: 31,
            kind: "issue",
            summary: "Keep the scroll position",
            since: "2026-01-02"
          },
          {
            number: 36,
            kind: "issue",
            summary: "Sort tags by name",
            since: "2026-01-06"
          }
        ]
      }
    }
  ],
  ShowReady: [
    {
      when: {
        readyList: []
      },
      outputs: {
        event: "listDone",
        listMessage: "Nothing is ready for agents to pick up."
      }
    },
    {
      outputs: {
        event: "listDone",
        listMessage: "2 items are ready for agents:\n- #31 Keep the scroll position\n- #36 Sort tags by name"
      }
    }
  ],
  ReportListFailure: [
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  ReadItem: [
    {
      when: {
        item: {
          number: 92,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Sync stops, left in triage three times",
          body: "Steps: sync twice. It stops.",
          comments: [
            {
              author: "maintainer",
              date: "2026-02-01",
              text: "> *This was generated by AI during triage.*\n\nProgress so far: reproduced once."
            },
            {
              author: "maintainer",
              date: "2026-03-01",
              text: "> *This was generated by AI during triage.*\n\nProgress so far: narrowed to the sync."
            },
            {
              author: "maintainer",
              date: "2026-04-01",
              text: "> *This was generated by AI during triage.*\n\nProgress so far: found the module."
            }
          ],
          labels: [
            "bug",
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    },
    {
      when: {
        item: {
          number: 91,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Sync stops, asked three times",
          body: "Steps: sync twice. It stops.",
          comments: [
            {
              author: "maintainer",
              date: "2026-02-01",
              text: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the sync stops\n\n**What we still need from you (@reporter):**\n\n- Can you attach the log?"
            },
            {
              author: "reporter",
              date: "2026-02-03",
              text: "Here is a little more."
            },
            {
              author: "maintainer",
              date: "2026-03-01",
              text: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the sync stops\n\n**What we still need from you (@reporter):**\n\n- Can you attach the log?"
            },
            {
              author: "reporter",
              date: "2026-03-03",
              text: "Here is a little more."
            },
            {
              author: "maintainer",
              date: "2026-04-01",
              text: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the sync stops\n\n**What we still need from you (@reporter):**\n\n- Can you attach the log?"
            },
            {
              author: "reporter",
              date: "2026-04-03",
              text: "Here is a little more."
            }
          ],
          labels: [
            "bug",
            "needs-info"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-info"
        ]
      }
    },
    {
      when: {
        item: {
          number: 60,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The tracker did not return item #60. Nothing was changed."
      }
    },
    {
      when: {
        item: {
          number: 42,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Import stops at an empty line",
          body: "Steps: import a file with an empty line. The lines after it are missing.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 43,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Export notes as CSV",
          body: "Today notes can only be exported as JSON. Add CSV.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 44,
          kind: "PR"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Add a dark theme",
          body: "Adds a dark theme to the settings page.",
          comments: [],
          labels: [
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: "+ theme: dark"
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    },
    {
      when: {
        item: {
          number: 45,
          kind: "issue"
        }
      },
      outputs: {
        event: "conflicting",
        itemContent: {
          title: "Search ignores accents",
          body: "Steps: search for cafe. Notes with café are not found.",
          comments: [],
          labels: [
            "bug",
            "needs-triage",
            "needs-info"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-triage",
          "needs-info"
        ]
      }
    },
    {
      when: {
        item: {
          number: 46,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Import loses lines",
          body: "Steps: import the file. Lines are missing.",
          comments: [
            {
              author: "maintainer",
              date: "2026-02-02",
              text: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the import stops at the first empty line\n\n**What we still need from you (@reporter):**\n\n- Which version do you run?\n- Can you attach the file?"
            },
            {
              author: "reporter",
              date: "2026-02-05",
              text: "I run version 3.1."
            }
          ],
          labels: [
            "bug",
            "needs-info"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-info"
        ]
      }
    },
    {
      when: {
        item: {
          number: 47,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Import is slow",
          body: "Steps: import 10,000 notes. It takes an hour.",
          comments: [
            {
              author: "maintainer",
              date: "2026-02-02",
              text: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the import stops at the first empty line\n\n**What we still need from you (@reporter):**\n\n- Which version do you run?\n- Can you attach the file?"
            }
          ],
          labels: [
            "bug",
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    },
    {
      when: {
        item: {
          number: 48,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Import fails on some files",
          body: "Steps: import the file. An error is shown.",
          comments: [
            {
              author: "maintainer",
              date: "2026-02-02",
              text: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the import stops at the first empty line\n\n**What we still need from you (@reporter):**\n\n- Which version do you run?\n- Can you attach the file?"
            }
          ],
          labels: [
            "bug",
            "needs-info"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-info"
        ]
      }
    },
    {
      when: {
        item: {
          number: 49,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Print view cuts the title",
          body: "Steps: print a note with a long title. The title is cut.",
          comments: [],
          labels: [
            "bug",
            "wontfix"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: true,
          diff: ""
        },
        stateRoles: [
          "wontfix"
        ]
      }
    },
    {
      when: {
        item: {
          number: 50,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Pin notes to the top",
          body: "Let me keep a note at the top of the list.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 51,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Sync with a calendar",
          body: "Show my notes in a calendar.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 52,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Notes vanish after a restart",
          body: "Steps: write a note, restart. The note is gone.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 53,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "It does not work",
          body: "The app does not work.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Offline export",
          body: "Today the export needs a connection. Let me export offline.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 55,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Share a note",
          body: "Today a note is private. Let me share one.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 56,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Tags get mixed up",
          body: "Steps: rename a tag. Notes of another tag change.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 57,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Undo removes too much",
          body: "Steps: type two lines, undo. Both are gone.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 58,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "List is not sorted by date",
          body: "Steps: open the list. It is sorted by title.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 61,
          kind: "issue"
        }
      },
      outputs: {
        event: "conflicting",
        itemContent: {
          title: "Conflicting labels on a locked item",
          body: "Steps: open the app twice. It freezes.",
          comments: [],
          labels: [
            "bug",
            "needs-triage",
            "ready-for-agent"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-triage",
          "ready-for-agent"
        ]
      }
    },
    {
      when: {
        item: {
          number: 62,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Unlabeled locked item",
          body: "Steps: open the app twice. It freezes.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 64,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Search inside attachments",
          body: "Steps: search for a word of an attachment. Nothing is found.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 65,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Notes in two columns",
          body: "Steps: widen the window. One column stays.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 66,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Crash on an old device",
          body: "Steps: start the app on the old device. It crashes.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 67,
          kind: "PR"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Rewrite the storage layer",
          body: "Moves the storage to a new format.",
          comments: [],
          labels: [
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: "+ storage: v2"
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    },
    {
      when: {
        item: {
          number: 68,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Faster start",
          body: "Today the app loads every note at start. Load them later.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 69,
          kind: "PR"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Fix the date format",
          body: "Shows dates in the reader's format.",
          comments: [],
          labels: [
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: "+ formatDate(date, locale)"
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Various changes",
          body: "Some improvements.",
          comments: [],
          labels: [
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: "+ misc"
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    },
    {
      when: {
        item: {
          number: 71,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Allow notes without a title",
          body: "Today a note needs a title. Make it optional.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Make it better",
          body: "The list should be better.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 74,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Locked conversation",
          body: "Steps: open a link in a note. Nothing happens.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 75,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Labels cannot be changed",
          body: "Steps: paste a picture. It is not shown.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 76,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Item cannot be closed",
          body: "Steps: zoom in. The text is blurred.",
          comments: [],
          labels: [],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: []
      }
    },
    {
      when: {
        item: {
          number: 78,
          kind: "issue"
        }
      },
      outputs: {
        event: "consistent",
        itemContent: {
          title: "Rare flicker",
          body: "Steps: scroll fast. The list flickers.",
          comments: [],
          labels: [
            "bug",
            "needs-triage"
          ],
          author: "reporter",
          created: "2026-01-10",
          closed: false,
          diff: ""
        },
        stateRoles: [
          "needs-triage"
        ]
      }
    }
  ],
  KeepNamedRole: [
    {
      when: {
        item: {
          number: 61,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The tracker refused to remove a label of item #61. Nothing was changed."
      }
    },
    {
      outputs: {
        event: "kept",
        labelChange: "Kept {{inputs.namedRole}} and removed the other state labels."
      }
    }
  ],
  ReadPriorNotes: [
    {
      when: {
        item: {
          number: 92,
          kind: "issue"
        }
      },
      outputs: {
        event: "resumed",
        priorNotes: {
          exist: true,
          reporterReplied: false,
          established: [
            "triage was left partial three times"
          ]
        },
        resolvedQuestions: [],
        openQuestions: []
      }
    },
    {
      when: {
        item: {
          number: 91,
          kind: "issue"
        }
      },
      outputs: {
        event: "labelDue",
        priorNotes: {
          exist: true,
          reporterReplied: true,
          established: [
            "the sync stops; the reporter was asked three times"
          ]
        },
        resolvedQuestions: [],
        openQuestions: [
          "Can you attach the log?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 46,
          kind: "issue"
        }
      },
      outputs: {
        event: "labelDue",
        priorNotes: {
          exist: true,
          reporterReplied: true,
          established: [
            "the import stops at the first empty line"
          ]
        },
        resolvedQuestions: [
          "Which version do you run? 3.1"
        ],
        openQuestions: [
          "Can you attach the file?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 47,
          kind: "issue"
        }
      },
      outputs: {
        event: "resumed",
        priorNotes: {
          exist: true,
          reporterReplied: false,
          established: [
            "the import stops at the first empty line"
          ]
        },
        resolvedQuestions: [],
        openQuestions: [
          "Which version do you run?",
          "Can you attach the file?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 48,
          kind: "issue"
        }
      },
      outputs: {
        event: "resumed",
        priorNotes: {
          exist: true,
          reporterReplied: false,
          established: [
            "the import stops at the first empty line"
          ]
        },
        resolvedQuestions: [],
        openQuestions: [
          "Which version do you run?",
          "Can you attach the file?"
        ]
      }
    },
    {
      when: {
        stateRole: "none"
      },
      outputs: {
        event: "labelDue",
        priorNotes: {
          exist: false,
          reporterReplied: false,
          established: []
        },
        resolvedQuestions: [],
        openQuestions: []
      }
    },
    {
      outputs: {
        event: "fresh",
        priorNotes: {
          exist: false,
          reporterReplied: false,
          established: []
        },
        resolvedQuestions: [],
        openQuestions: []
      }
    }
  ],
  SetNeedsTriage: [
    {
      when: {
        item: {
          number: 91,
          kind: "issue"
        }
      },
      outputs: {
        event: "resumed",
        needsTriageChange: "Set needs-triage in place of needs-info."
      }
    },
    {
      when: {
        item: {
          number: 62,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The tracker refused the label needs-triage on item #62. Nothing was changed."
      }
    },
    {
      when: {
        item: {
          number: 46,
          kind: "issue"
        }
      },
      outputs: {
        event: "resumed",
        needsTriageChange: "Set needs-triage in place of needs-info."
      }
    },
    {
      outputs: {
        event: "fresh",
        needsTriageChange: "Set needs-triage on the unlabeled item."
      }
    }
  ],
  PresentUpdatedPicture: [
    {
      outputs: {
        event: "presented",
        updatedPicture: "Established: {{inputs.priorNotes.established}}\nAnswered since: {{inputs.resolvedQuestions}}\nStill open: {{inputs.openQuestions}}"
      }
    }
  ],
  ExploreCodebase: [
    {
      when: {
        repoPath: {
          matches: "/missing$"
        }
      },
      outputs: {
        event: "failed",
        failure: "The codebase {{inputs.repoPath}} could not be read. The label changes already made stand."
      }
    },
    {
      outputs: {
        event: "explored",
        codebaseFindings: {
          summary: "The request concerns the note list and its import and export.",
          places: [
            "src/notes/import.ts",
            "src/notes/export.ts"
          ],
          glossary: [
            "note",
            "tag"
          ],
          adrs: [
            "docs/adr/0003-plain-text-notes.md"
          ]
        }
      }
    }
  ],
  CheckRedundancy: [
    {
      when: {
        item: {
          number: 64,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The search of the codebase could not be done for item #64. The label needs-triage was set."
      }
    },
    {
      when: {
        item: {
          number: 50,
          kind: "issue"
        }
      },
      outputs: {
        event: "checked",
        redundancy: {
          implemented: true,
          where: "src/notes/pin.ts",
          searched: [
            "pin",
            "favourite",
            "src/notes/"
          ]
        }
      }
    },
    {
      outputs: {
        event: "checked",
        redundancy: {
          implemented: false,
          where: "",
          searched: [
            "src/notes/",
            "the request's terms",
            "their synonyms in GLOSSARY.md"
          ]
        }
      }
    }
  ],
  CheckPriorRejection: [
    {
      when: {
        item: {
          number: 65,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The entries of .out-of-scope/ could not be read for item #65. The label needs-triage was set."
      }
    },
    {
      when: {
        item: {
          number: 51,
          kind: "issue"
        }
      },
      outputs: {
        event: "checked",
        priorRejections: [
          {
            path: ".out-of-scope/calendar.md",
            resemblance: "It rejected a calendar view of notes."
          }
        ]
      }
    },
    {
      outputs: {
        event: "checked",
        priorRejections: []
      }
    }
  ],
  ReportGatherFailure: [
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  GiveRecommendation: [
    {
      when: {
        item: {
          number: 50,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "alreadyImplemented",
          reasoning: "Notes can be pinned today.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "Yes, in src/notes/pin.ts; searched pin and favourite.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 51,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "rejected",
          reasoning: "A calendar view was rejected before.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ".out-of-scope/calendar.md rejected a calendar view of notes."
        }
      }
    },
    {
      when: {
        item: {
          number: 43,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 55,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 68,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 71,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 44,
          kind: "PR"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: "",
          reasoning: "The PR is small and needs a last look before it is merged.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 67,
          kind: "PR"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: "",
          reasoning: "The PR is small and needs a last look before it is merged.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 69,
          kind: "PR"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: "",
          reasoning: "The PR is small and needs a last look before it is merged.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        }
      },
      outputs: {
        recommendation: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: "",
          reasoning: "The PR is small and needs a last look before it is merged.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      when: {
        analysisRequest: {
          matches: "."
        }
      },
      outputs: {
        recommendation: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "Looked into as asked: {{inputs.analysisRequest}}. The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    },
    {
      outputs: {
        recommendation: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: "",
          reasoning: "The item describes one behaviour and how to see it.",
          codebaseSummary: "The request concerns src/notes/import.ts and src/notes/export.ts.",
          implementedNote: "No; searched src/notes/ and the request's synonyms.",
          rejectionNote: ""
        }
      }
    }
  ],
  AnalyseFurther: [
    {
      when: {
        analysisRequest: {
          contains: "archive"
        }
      },
      outputs: {
        event: "failed",
        failure: "The archived part of the codebase could not be read. The label changes already made stand; nothing else was changed."
      }
    },
    {
      outputs: {
        event: "analysed",
        codebaseFindings: {
          summary: "The request concerns the note list and its import and export. Looked into as asked: {{inputs.analysisRequest}}.",
          places: [
            "src/notes/import.ts",
            "src/notes/export.ts"
          ],
          glossary: [
            "note",
            "tag"
          ],
          adrs: [
            "docs/adr/0003-plain-text-notes.md"
          ]
        }
      }
    }
  ],
  ReportAnalysisFailure: [
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  PickCheck: [
    {
      when: {
        item: {
          number: 44,
          kind: "PR"
        }
      },
      outputs: {
        event: "pullRequest"
      }
    },
    {
      when: {
        item: {
          number: 67,
          kind: "PR"
        }
      },
      outputs: {
        event: "pullRequest"
      }
    },
    {
      when: {
        item: {
          number: 69,
          kind: "PR"
        }
      },
      outputs: {
        event: "pullRequest"
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        }
      },
      outputs: {
        event: "pullRequest"
      }
    },
    {
      when: {
        item: {
          number: 43,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 50,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 51,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 55,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 58,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 68,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 71,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        }
      },
      outputs: {
        event: "enhancement"
      }
    },
    {
      outputs: {
        event: "bug"
      }
    }
  ],
  ReproduceBug: [
    {
      when: {
        item: {
          number: 66,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The old device needed to reproduce item #66 is not available. The label needs-triage was set."
      }
    },
    {
      when: {
        item: {
          number: 52,
          kind: "issue"
        }
      },
      outputs: {
        event: "refuted",
        verification: {
          result: "refuted",
          done: "Wrote a note and restarted, three times.",
          seen: "The note was still there each time.",
          codePath: "",
          missing: []
        }
      }
    },
    {
      when: {
        item: {
          number: 53,
          kind: "issue"
        }
      },
      outputs: {
        event: "insufficient",
        verification: {
          result: "insufficient",
          done: "Read the item.",
          seen: "It gives no steps to follow.",
          codePath: "",
          missing: [
            "What did you do, step by step?",
            "What did you expect to see?"
          ]
        }
      }
    },
    {
      outputs: {
        event: "confirmed",
        verification: {
          result: "confirmed",
          done: "Followed the reporter's steps.",
          seen: "It happens as reported.",
          codePath: "src/notes/import.ts, readLines",
          missing: []
        }
      }
    }
  ],
  CheckDiff: [
    {
      when: {
        item: {
          number: 67,
          kind: "PR"
        }
      },
      outputs: {
        event: "failed",
        failure: "The PR #67 could not be checked out. No label was changed."
      }
    },
    {
      when: {
        item: {
          number: 69,
          kind: "PR"
        }
      },
      outputs: {
        event: "refuted",
        verification: {
          result: "refuted",
          done: "Checked the PR out and ran the date tests.",
          seen: "Two of the date tests fail.",
          codePath: "",
          missing: []
        }
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        }
      },
      outputs: {
        event: "insufficient",
        verification: {
          result: "insufficient",
          done: "Read the PR.",
          seen: "It does not say what the changes are for.",
          codePath: "",
          missing: [
            "What is each change meant to do?"
          ]
        }
      }
    },
    {
      outputs: {
        event: "confirmed",
        verification: {
          result: "confirmed",
          done: "Checked the PR out and ran its tests.",
          seen: "The diff does what it says and the tests pass.",
          codePath: "src/settings/theme.ts, applyTheme",
          missing: []
        }
      }
    }
  ],
  CheckCurrentBehaviour: [
    {
      when: {
        item: {
          number: 68,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The part of the codebase that item #68 describes could not be read. The label needs-triage was set."
      }
    },
    {
      when: {
        item: {
          number: 71,
          kind: "issue"
        }
      },
      outputs: {
        event: "refuted",
        verification: {
          result: "refuted",
          done: "Compared the description with the code.",
          seen: "A note can be saved without a title today.",
          codePath: "",
          missing: []
        }
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        }
      },
      outputs: {
        event: "insufficient",
        verification: {
          result: "insufficient",
          done: "Read the item.",
          seen: "It does not say how the list behaves today.",
          codePath: "",
          missing: [
            "What does the list do today that should change?"
          ]
        }
      }
    },
    {
      outputs: {
        event: "confirmed",
        verification: {
          result: "confirmed",
          done: "Compared the description with the code.",
          seen: "The project behaves as described.",
          codePath: "src/notes/export.ts, exportNotes",
          missing: []
        }
      }
    }
  ],
  ReportResult: [
    {
      when: {
        item: {
          number: 52,
          kind: "issue"
        }
      },
      outputs: {
        event: "choiceDue",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} The claim did not hold up; you choose the outcome."
      }
    },
    {
      when: {
        item: {
          number: 69,
          kind: "PR"
        }
      },
      outputs: {
        event: "choiceDue",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} The claim did not hold up; you choose the outcome."
      }
    },
    {
      when: {
        item: {
          number: 71,
          kind: "issue"
        }
      },
      outputs: {
        event: "choiceDue",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} The claim did not hold up; you choose the outcome."
      }
    },
    {
      when: {
        item: {
          number: 53,
          kind: "issue"
        }
      },
      outputs: {
        event: "choiceDue",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} Missing: {{inputs.verification.missing}} I recommend needs-info; you choose the outcome."
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        }
      },
      outputs: {
        event: "choiceDue",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} Missing: {{inputs.verification.missing}} I recommend needs-info; you choose the outcome."
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        }
      },
      outputs: {
        event: "choiceDue",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} Missing: {{inputs.verification.missing}} I recommend needs-info; you choose the outcome."
      }
    },
    {
      outputs: {
        event: "stands",
        verificationMessage: "{{inputs.verification.result}}: {{inputs.verification.done}} {{inputs.verification.seen}} Code path: {{inputs.verification.codePath}}. Your earlier direction still stands."
      }
    }
  ],
  ReportCheckFailure: [
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  DecideGrilling: [
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        grilling: "ruledOut"
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "Which file formats must the export support?",
          "Who may run the export?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "Which file formats must the export support?",
          "Who may run the export?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "Which file formats must the export support?",
          "Who may run the export?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "Which file formats must the export support?",
          "Who may run the export?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        }
      },
      outputs: {
        event: "needed",
        openQuestions: [
          "Which file formats must the export support?",
          "Who may run the export?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 53,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "{{inputs.verification.missing.0}}"
        ]
      }
    },
    {
      when: {
        item: {
          number: 53,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "{{inputs.verification.missing.0}}"
        ]
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "{{inputs.verification.missing.0}}"
        ]
      }
    },
    {
      when: {
        item: {
          number: 70,
          kind: "PR"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "{{inputs.verification.missing.0}}"
        ]
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "{{inputs.verification.missing.0}}"
        ]
      }
    },
    {
      when: {
        item: {
          number: 72,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "notNeeded",
        openQuestions: [
          "{{inputs.verification.missing.0}}"
        ]
      }
    },
    {
      when: {
        item: {
          number: 55,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: [
          "Who may see a shared note?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 56,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: [
          "What is a tag called when it is renamed?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 57,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: [
          "What is a tag called when it is renamed?"
        ]
      }
    },
    {
      when: {
        item: {
          number: 46,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        item: {
          number: 46,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        item: {
          number: 47,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        item: {
          number: 47,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        item: {
          number: 48,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        item: {
          number: 48,
          kind: "issue"
        },
        grilling: "undecided",
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needed",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        grilling: "asked"
      },
      outputs: {
        event: "needed",
        openQuestions: [
          "What exactly should change, in one sentence?"
        ]
      }
    },
    {
      outputs: {
        event: "notNeeded",
        openQuestions: "{{inputs.openQuestions}}"
      }
    }
  ],
  LoadSkills: [
    {
      when: {
        item: {
          number: 57,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The skill domain-modeling is unavailable. The label needs-triage was set; no question was asked."
      }
    },
    {
      outputs: {
        event: "loaded",
        skillGuidance: {
          grilling: "Ask a few questions a round, each answerable on its own; stop when nothing is open.",
          domainModeling: "Prefer the glossary's terms; write a sharpened term to GLOSSARY.md and a lasting choice to an ADR."
        }
      }
    }
  ],
  AskRound: [
    {
      when: {
        stillBlocking: []
      },
      outputs: {
        event: "asked",
        questionRound: [
          "Is there anything about this request that should be looked at again?"
        ]
      }
    },
    {
      outputs: {
        event: "asked",
        questionRound: "{{inputs.stillBlocking}}"
      }
    }
  ],
  RecordDecisions: [
    {
      when: {
        item: {
          number: 56,
          kind: "issue"
        },
        roundReply: {
          matches: "."
        }
      },
      outputs: {
        event: "failed",
        failure: "GLOSSARY.md could not be written. The label needs-triage was set; no document was changed."
      }
    },
    {
      when: {
        roundReply: ""
      },
      outputs: {
        event: "recorded",
        grillingDecisions: "{{inputs.grillingDecisions}}",
        openQuestions: "{{inputs.openQuestions}}",
        documentChanges: "{{inputs.documentChanges}}"
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        roundReply: {
          matches: "CSV[\\s\\S]*[Ee]ditors"
        }
      },
      outputs: {
        event: "recorded",
        grillingDecisions: [
          "The export supports CSV.",
          "Editors may run the export."
        ],
        openQuestions: [],
        documentChanges: [
          "GLOSSARY.md: offline export"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        openQuestions: [
          "Which file formats must the export support?",
          "Who may run the export?"
        ],
        roundReply: {
          contains: "CSV"
        }
      },
      outputs: {
        event: "recorded",
        grillingDecisions: [
          "The export supports CSV."
        ],
        openQuestions: [
          "Who may run the export?"
        ],
        documentChanges: [
          "GLOSSARY.md: offline export"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        },
        openQuestions: [
          "Who may run the export?"
        ],
        roundReply: {
          matches: "[Ee]ditors"
        }
      },
      outputs: {
        event: "recorded",
        grillingDecisions: [
          "The export supports CSV.",
          "Editors may run the export."
        ],
        openQuestions: [],
        documentChanges: [
          "GLOSSARY.md: offline export"
        ]
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        }
      },
      outputs: {
        event: "recorded",
        grillingDecisions: "{{inputs.grillingDecisions}}",
        openQuestions: "{{inputs.openQuestions}}",
        documentChanges: "{{inputs.documentChanges}}"
      }
    },
    {
      outputs: {
        event: "recorded",
        grillingDecisions: [
          "{{inputs.roundReply}}"
        ],
        openQuestions: [],
        documentChanges: []
      }
    }
  ],
  AssessShape: [
    {
      when: {
        openQuestions: []
      },
      outputs: {
        event: "inShape",
        stillBlocking: []
      }
    },
    {
      when: {
        grillingStopped: true
      },
      outputs: {
        event: "cutShort",
        stillBlocking: "{{inputs.openQuestions}}"
      }
    },
    {
      outputs: {
        event: "anotherRound",
        stillBlocking: "{{inputs.openQuestions}}"
      }
    }
  ],
  ReportGrilling: [
    {
      when: {
        item: {
          number: 55,
          kind: "issue"
        }
      },
      outputs: {
        event: "choiceDue",
        grillingMessage: "Established: {{inputs.grillingDecisions}} Changed: {{inputs.documentChanges}} Still open: {{inputs.openQuestions}} Sharing needs accounts, which the project does not have; you choose the outcome."
      }
    },
    {
      when: {
        stillBlocking: []
      },
      outputs: {
        event: "stands",
        grillingMessage: "Established: {{inputs.grillingDecisions}} Changed: {{inputs.documentChanges}} Still open: {{inputs.openQuestions}} Your earlier direction still stands."
      }
    },
    {
      outputs: {
        event: "choiceDue",
        grillingMessage: "Established: {{inputs.grillingDecisions}} Changed: {{inputs.documentChanges}} Still open: {{inputs.openQuestions}} The request is not in shape; you choose the outcome."
      }
    }
  ],
  ReportGrillingFailure: [
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  CheckDetails: [
    {
      when: {
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "unclear",
        settledCategory: "{{inputs.direction.category}}",
        settledReason: "",
        missingDetails: [
          "Is the request already implemented, or is it rejected?"
        ]
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "unclear",
        settledCategory: "{{inputs.direction.category}}",
        settledReason: "",
        missingDetails: [
          "Is the request already implemented, or is it rejected?"
        ]
      }
    },
    {
      outputs: {
        event: "complete",
        settledCategory: "{{inputs.direction.category}}",
        settledReason: "{{inputs.direction.wontfixReason}}",
        missingDetails: []
      }
    }
  ],
  CheckMove: [
    {
      when: {
        stateRole: "needs-info",
        direction: {
          category: "bug",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "needs-info",
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "needs-info"
      },
      outputs: {
        event: "unusual",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: this move is not among the listed state transitions."
      }
    },
    {
      when: {
        stateRole: "ready-for-agent",
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "ready-for-agent",
        direction: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "ready-for-agent"
      },
      outputs: {
        event: "unusual",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: this move is not among the listed state transitions."
      }
    },
    {
      when: {
        stateRole: "ready-for-human",
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "ready-for-human",
        direction: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "ready-for-human"
      },
      outputs: {
        event: "unusual",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: this move is not among the listed state transitions."
      }
    },
    {
      when: {
        stateRole: "wontfix",
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "wontfix",
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "wontfix",
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "wontfix",
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: the state stays the same."
      }
    },
    {
      when: {
        stateRole: "wontfix"
      },
      outputs: {
        event: "unusual",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: this move is not among the listed state transitions."
      }
    },
    {
      outputs: {
        event: "ordinary",
        moveNote: "from {{inputs.stateRole}} to {{inputs.direction.state}}: this move is listed, or the state stays the same."
      }
    }
  ],
  PickOutcome: [
    {
      when: {
        direction: {
          category: "bug",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needsTriage"
      }
    },
    {
      when: {
        direction: {
          category: "bug",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needsInfo"
      }
    },
    {
      when: {
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "readyForAgent"
      }
    },
    {
      when: {
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "readyForHuman"
      }
    },
    {
      when: {
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "alreadyImplemented"
      }
    },
    {
      when: {
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "rejectedBug"
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needsTriage"
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "needsInfo"
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "readyForAgent"
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "readyForHuman"
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "alreadyImplemented"
      }
    },
    {
      when: {
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "rejectedEnhancement"
      }
    }
  ],
  WriteAgentBrief: [
    {
      when: {
        docsDir: {
          matches: "/missing$"
        }
      },
      outputs: {
        event: "failed",
        failure: "AGENT-BRIEF.md could not be read in {{inputs.docsDir}}. No comment was posted for this outcome."
      }
    },
    {
      when: {
        item: {
          number: 44,
          kind: "PR"
        }
      },
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Agent Brief\n\n**Next step:** make the change the diff starts.\n\n**Current behaviour:** {{inputs.itemContent.body}}\n\n**Checked:** {{inputs.verification.seen}} Code path: {{inputs.verification.codePath}}\n\n**Decided:** {{inputs.grillingDecisions}}"
      }
    },
    {
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Agent Brief\n\n**Summary:** {{inputs.itemContent.title}}\n\n**Current behaviour:** {{inputs.itemContent.body}}\n\n**Checked:** {{inputs.verification.seen}} Code path: {{inputs.verification.codePath}}\n\n**Decided:** {{inputs.grillingDecisions}}"
      }
    }
  ],
  WriteHumanBrief: [
    {
      when: {
        docsDir: {
          matches: "/missing$"
        }
      },
      outputs: {
        event: "failed",
        failure: "AGENT-BRIEF.md could not be read in {{inputs.docsDir}}. No comment was posted for this outcome."
      }
    },
    {
      outputs: {
        event: "written",
        whyHuman: "It needs manual testing on real devices.",
        comment: "> *This was generated by AI during triage.*\n\n## Brief\n\n**Summary:** {{inputs.itemContent.title}}\n\n**Current behaviour:** {{inputs.itemContent.body}}\n\n**Checked:** {{inputs.verification.seen}} Code path: {{inputs.verification.codePath}}\n\n**Decided:** {{inputs.grillingDecisions}}\n\n**Why it cannot be delegated:** It needs manual testing on real devices."
      }
    }
  ],
  WriteTriageNotes: [
    {
      when: {
        item: {
          number: 53,
          kind: "issue"
        }
      },
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- {{inputs.verification.seen}}\n\n**What we still need from you (@reporter):**\n\n- What did you do, step by step?\n- What did you expect to see?"
      }
    },
    {
      when: {
        item: {
          number: 46,
          kind: "issue"
        }
      },
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the import stops at the first empty line\n- the reporter runs version 3.1\n\n**What we still need from you (@reporter):**\n\n- Can you attach the file?"
      }
    },
    {
      when: {
        item: {
          number: 47,
          kind: "issue"
        }
      },
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the import stops at the first empty line\n\n**What we still need from you (@reporter):**\n\n- Which version do you run?\n- Can you attach the file?"
      }
    },
    {
      when: {
        item: {
          number: 48,
          kind: "issue"
        }
      },
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the import stops at the first empty line\n\n**What we still need from you (@reporter):**\n\n- Which version do you run?\n- Can you attach the file?"
      }
    },
    {
      when: {
        item: {
          number: 54,
          kind: "issue"
        }
      },
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- {{inputs.grillingDecisions}}\n\n**What we still need from you (@reporter):**\n\n- {{inputs.openQuestions}}"
      }
    },
    {
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- {{inputs.verification.seen}}\n\n**What we still need from you (@reporter):**\n\n- Which version do you run, and does it happen with a new note too?"
      }
    }
  ],
  NoteProgress: [
    {
      when: {
        item: {
          number: 78,
          kind: "issue"
        }
      },
      outputs: {
        event: "nothingToNote"
      }
    },
    {
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\nProgress so far: {{inputs.verification.seen}}"
      }
    }
  ],
  PointToImplementation: [
    {
      when: {
        item: {
          number: 50,
          kind: "issue"
        }
      },
      outputs: {
        event: "written",
        implementationPlace: "src/notes/pin.ts",
        comment: "> *This was generated by AI during triage.*\n\nThis already exists: see src/notes/pin.ts."
      }
    },
    {
      outputs: {
        event: "written",
        implementationPlace: "src/notes/import.ts",
        comment: "> *This was generated by AI during triage.*\n\nThis already exists: see src/notes/import.ts."
      }
    }
  ],
  ExplainRejection: [
    {
      outputs: {
        event: "written",
        comment: "> *This was generated by AI during triage.*\n\nThank you for the report. We will not fix this. {{inputs.maintainerNote}}"
      }
    }
  ],
  RecordRejection: [
    {
      when: {
        docsDir: {
          matches: "/missing$"
        }
      },
      outputs: {
        event: "failed",
        failure: "OUT-OF-SCOPE.md could not be read in {{inputs.docsDir}}. No comment was posted for this outcome."
      }
    },
    {
      when: {
        item: {
          number: 51,
          kind: "issue"
        }
      },
      outputs: {
        event: "recorded",
        rejectionEntry: ".out-of-scope/calendar.md",
        comment: "> *This was generated by AI during triage.*\n\nThank you for the idea. It is out of scope; the reasons are in .out-of-scope/calendar.md."
      }
    },
    {
      when: {
        item: {
          number: 43,
          kind: "issue"
        }
      },
      outputs: {
        event: "recorded",
        rejectionEntry: ".out-of-scope/csv-export.md",
        comment: "> *This was generated by AI during triage.*\n\nThank you for the idea. It is out of scope; the reasons are in .out-of-scope/csv-export.md."
      }
    },
    {
      outputs: {
        event: "recorded",
        rejectionEntry: ".out-of-scope/request.md",
        comment: "> *This was generated by AI during triage.*\n\nThank you for the idea. It is out of scope; the reasons are in .out-of-scope/request.md."
      }
    }
  ],
  PostComment: [
    {
      when: {
        item: {
          number: 74,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The tracker refused the comment on item #74. The label needs-triage was set."
      }
    },
    {
      outputs: {
        event: "posted",
        postedComment: "https://tracker.example/{{inputs.tracker}}/{{inputs.item.number}}#comment-1"
      }
    }
  ],
  SetLabels: [
    {
      when: {
        item: {
          number: 75,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The tracker refused the labels on item #75. The comment was posted."
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "bug",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: bug",
          "triage"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "bug",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: bug",
          "waiting for reporter"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: bug",
          "agent can start"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: bug",
          "needs a person"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "type: bug",
          "declined"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "type: bug",
          "declined"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "enhancement",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: feature",
          "triage"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: feature",
          "waiting for reporter"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: feature",
          "agent can start"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "type: feature",
          "needs a person"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "type: feature",
          "declined"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "type: bug",
          enhancement: "type: feature",
          "needs-triage": "triage",
          "needs-info": "waiting for reporter",
          "ready-for-agent": "agent can start",
          "ready-for-human": "needs a person",
          wontfix: "declined"
        },
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "type: feature",
          "declined"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "bug",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "bug",
          "needs-triage"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "bug",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "bug",
          "needs-info"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "bug",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "bug",
          "ready-for-agent"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "bug",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "bug",
          "ready-for-human"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "bug",
          "wontfix"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "bug",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "bug",
          "wontfix"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "enhancement",
          state: "needs-triage",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "enhancement",
          "needs-triage"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "enhancement",
          state: "needs-info",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "enhancement",
          "needs-info"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "enhancement",
          state: "ready-for-agent",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "enhancement",
          "ready-for-agent"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "enhancement",
          state: "ready-for-human",
          wontfixReason: ""
        }
      },
      outputs: {
        event: "set",
        labelsSet: [
          "enhancement",
          "ready-for-human"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "alreadyImplemented"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "enhancement",
          "wontfix"
        ]
      }
    },
    {
      when: {
        labelMapping: {
          bug: "bug",
          enhancement: "enhancement",
          "needs-triage": "needs-triage",
          "needs-info": "needs-info",
          "ready-for-agent": "ready-for-agent",
          "ready-for-human": "ready-for-human",
          wontfix: "wontfix"
        },
        direction: {
          category: "enhancement",
          state: "wontfix",
          wontfixReason: "rejected"
        }
      },
      outputs: {
        event: "closeDue",
        labelsSet: [
          "enhancement",
          "wontfix"
        ]
      }
    }
  ],
  CloseItem: [
    {
      when: {
        item: {
          number: 76,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "The tracker refused to close item #76. The comment was posted and the labels were set."
      }
    },
    {
      outputs: {
        event: "closed",
        closure: "Closed #{{inputs.item.number}}."
      }
    }
  ],
  ReportApplyFailure: [
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "Triage stopped. {{inputs.failure}}"
      }
    }
  ],
  PlanChange: [
    {
      when: {
        item: {
          number: 85,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        failure: "Item #85 could not be read from the tracker. Nothing was changed."
      }
    },
    {
      when: {
        item: {
          number: 84,
          kind: "issue"
        },
        requestedChanges: {
          matches: "[Rr]eopen"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "wontfix",
          targetState: "needs-triage",
          category: "bug",
          addLabels: [
            "needs-triage"
          ],
          removeLabels: [
            "wontfix"
          ],
          unusual: true,
          conflicting: false,
          closes: false,
          closedNow: true,
          reopen: true,
          brief: "notApplicable",
          flagNote: "Leaving wontfix is not a listed transition.",
          open: []
        }
      }
    },
    {
      when: {
        requestedChanges: {
          matches: "."
        }
      },
      outputs: {
        event: "planned",
        plan: "{{inputs.plan}}"
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Nn]o brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "bug",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "declined",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Ww]ith a brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "bug",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "wanted",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "ready-for-agent"
      },
      outputs: {
        event: "detailOpen",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "bug",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "open",
          flagNote: "",
          open: [
            "Do you want an agent brief?"
          ]
        }
      }
    },
    {
      when: {
        item: {
          number: 81,
          kind: "issue"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Nn]o brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "enhancement",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "declined",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 81,
          kind: "issue"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Ww]ith a brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "enhancement",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "wanted",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 81,
          kind: "issue"
        },
        targetState: "ready-for-agent"
      },
      outputs: {
        event: "detailOpen",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "enhancement",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "open",
          flagNote: "",
          open: [
            "Do you want an agent brief?"
          ]
        }
      }
    },
    {
      when: {
        item: {
          number: 83,
          kind: "PR"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Nn]o brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "ready-for-human",
          targetState: "ready-for-agent",
          category: "enhancement",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "ready-for-human"
          ],
          unusual: true,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "declined",
          flagNote: "Leaving ready-for-human is not a listed transition.",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 83,
          kind: "PR"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Ww]ith a brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "ready-for-human",
          targetState: "ready-for-agent",
          category: "enhancement",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "ready-for-human"
          ],
          unusual: true,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "wanted",
          flagNote: "Leaving ready-for-human is not a listed transition.",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 83,
          kind: "PR"
        },
        targetState: "ready-for-agent"
      },
      outputs: {
        event: "detailOpen",
        plan: {
          currentState: "ready-for-human",
          targetState: "ready-for-agent",
          category: "enhancement",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "ready-for-human"
          ],
          unusual: true,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "open",
          flagNote: "Leaving ready-for-human is not a listed transition.",
          open: [
            "Do you want an agent brief?"
          ]
        }
      }
    },
    {
      when: {
        item: {
          number: 88,
          kind: "issue"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Nn]o brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "bug",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage",
            "needs-info"
          ],
          unusual: false,
          conflicting: true,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "declined",
          flagNote: "The item carries needs-triage and needs-info; ready-for-agent replaces both.",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 88,
          kind: "issue"
        },
        targetState: "ready-for-agent",
        maintainerWords: {
          matches: "[Ww]ith a brief"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "bug",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage",
            "needs-info"
          ],
          unusual: false,
          conflicting: true,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "wanted",
          flagNote: "The item carries needs-triage and needs-info; ready-for-agent replaces both.",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 88,
          kind: "issue"
        },
        targetState: "ready-for-agent"
      },
      outputs: {
        event: "detailOpen",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-agent",
          category: "bug",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [
            "needs-triage",
            "needs-info"
          ],
          unusual: false,
          conflicting: true,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "open",
          flagNote: "The item carries needs-triage and needs-info; ready-for-agent replaces both.",
          open: [
            "Do you want an agent brief?"
          ]
        }
      }
    },
    {
      when: {
        item: {
          number: 82,
          kind: "issue"
        },
        targetState: "ready-for-agent"
      },
      outputs: {
        event: "detailOpen",
        plan: {
          currentState: "none",
          targetState: "ready-for-agent",
          category: "",
          addLabels: [
            "ready-for-agent"
          ],
          removeLabels: [],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "open",
          flagNote: "",
          open: [
            "Do you want an agent brief?",
            "Is this a bug or an enhancement?"
          ]
        }
      }
    },
    {
      when: {
        item: {
          number: 82,
          kind: "issue"
        },
        targetState: "ready-for-human"
      },
      outputs: {
        event: "detailOpen",
        plan: {
          currentState: "none",
          targetState: "ready-for-human",
          category: "",
          addLabels: [
            "ready-for-human"
          ],
          removeLabels: [],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: [
            "Is this a bug or an enhancement?"
          ]
        }
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "needs-triage"
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "needs-triage",
          category: "bug",
          addLabels: [],
          removeLabels: [],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "needs-info"
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "needs-info",
          category: "bug",
          addLabels: [
            "needs-info"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "ready-for-human"
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-human",
          category: "bug",
          addLabels: [
            "ready-for-human"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 80,
          kind: "issue"
        },
        targetState: "wontfix"
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "wontfix",
          category: "bug",
          addLabels: [
            "wontfix"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: true,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 81,
          kind: "issue"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "wontfix",
          category: "enhancement",
          addLabels: [
            "wontfix"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: true,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 89,
          kind: "issue"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "wontfix",
          category: "enhancement",
          addLabels: [
            "wontfix"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: true,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 84,
          kind: "issue"
        }
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "wontfix",
          targetState: "needs-triage",
          category: "bug",
          addLabels: [
            "needs-triage"
          ],
          removeLabels: [
            "wontfix"
          ],
          unusual: true,
          conflicting: false,
          closes: false,
          closedNow: true,
          reopen: false,
          brief: "notApplicable",
          flagNote: "Leaving wontfix is not a listed transition.",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 87,
          kind: "issue"
        },
        targetState: "ready-for-human"
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "ready-for-human",
          category: "bug",
          addLabels: [
            "ready-for-human"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: false,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    },
    {
      when: {
        item: {
          number: 87,
          kind: "issue"
        },
        targetState: "wontfix"
      },
      outputs: {
        event: "planned",
        plan: {
          currentState: "needs-triage",
          targetState: "wontfix",
          category: "bug",
          addLabels: [
            "wontfix"
          ],
          removeLabels: [
            "needs-triage"
          ],
          unusual: false,
          conflicting: false,
          closes: true,
          closedNow: false,
          reopen: false,
          brief: "notApplicable",
          flagNote: "",
          open: []
        }
      }
    }
  ],
  DraftChange: [
    {
      when: {
        targetState: "ready-for-agent",
        briefWanted: false
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: ""
        }
      }
    },
    {
      when: {
        docsDir: {
          matches: "/missing$"
        }
      },
      outputs: {
        event: "failed",
        failure: "The guides in {{inputs.docsDir}} could not be read. Nothing was changed."
      }
    },
    {
      when: {
        targetState: "ready-for-agent"
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "> *This was generated by AI during triage.*\n\n## Agent Brief\n\n**Summary:** item #{{inputs.item.number}}, as asked: {{inputs.maintainerWords}}\n\n{{inputs.requestedChanges}}",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: ""
        }
      }
    },
    {
      when: {
        targetState: "ready-for-human"
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "> *This was generated by AI during triage.*\n\n## Brief\n\n**Summary:** item #{{inputs.item.number}}, as asked: {{inputs.maintainerWords}}\n\n**Why it cannot be delegated:** It needs manual testing on real devices.\n\n{{inputs.requestedChanges}}",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: ""
        }
      }
    },
    {
      when: {
        targetState: "needs-info"
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- the maintainer read the item\n\n**What we still need from you (@reporter):**\n\n- Which version do you run?\n\n{{inputs.requestedChanges}}",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: ""
        }
      }
    },
    {
      when: {
        targetState: "needs-triage"
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 81,
          kind: "issue"
        }
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "> *This was generated by AI during triage.*\n\nThank you for the idea. It is out of scope; the reasons are in .out-of-scope/themes.md.\n\n{{inputs.requestedChanges}}",
          outOfScopePath: ".out-of-scope/themes.md",
          outOfScopeText: "# Themes\n\nRejected: the project keeps one look.",
          implementationPlace: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 89,
          kind: "issue"
        }
      },
      outputs: {
        event: "drafted",
        draft: {
          comment: "> *This was generated by AI during triage.*\n\nThis already exists: see src/notes/pin.ts.\n\n{{inputs.requestedChanges}}",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: "src/notes/pin.ts"
        }
      }
    },
    {
      outputs: {
        event: "drafted",
        draft: {
          comment: "> *This was generated by AI during triage.*\n\nThank you for the report. We will not fix this.\n\n{{inputs.requestedChanges}}",
          outOfScopePath: "",
          outOfScopeText: "",
          implementationPlace: ""
        }
      }
    }
  ],
  ApplyChange: [
    {
      when: {
        item: {
          number: 87,
          kind: "issue"
        }
      },
      outputs: {
        event: "failed",
        report: {
          done: [
            "posted the comment"
          ],
          failed: "The tracker refused the labels of item #87."
        }
      }
    },
    {
      when: {
        targetState: "ready-for-agent",
        briefWanted: false
      },
      outputs: {
        event: "applied",
        report: {
          done: [
            "set the labels"
          ],
          failed: ""
        }
      }
    },
    {
      when: {
        targetState: "needs-triage"
      },
      outputs: {
        event: "applied",
        report: {
          done: [
            "set the labels"
          ],
          failed: ""
        }
      }
    },
    {
      when: {
        item: {
          number: 81,
          kind: "issue"
        },
        targetState: "wontfix"
      },
      outputs: {
        event: "applied",
        report: {
          done: [
            "wrote .out-of-scope/themes.md",
            "posted the comment",
            "set the labels",
            "closed the item"
          ],
          failed: ""
        }
      }
    },
    {
      when: {
        targetState: "wontfix"
      },
      outputs: {
        event: "applied",
        report: {
          done: [
            "posted the comment",
            "set the labels",
            "closed the item"
          ],
          failed: ""
        }
      }
    },
    {
      outputs: {
        event: "applied",
        report: {
          done: [
            "posted the comment",
            "set the labels"
          ],
          failed: ""
        }
      }
    }
  ],
  TellOverrideFailure: [
    {
      when: {
        report: {
          absent: true
        }
      },
      outputs: {
        event: "toolFailed",
        failureMessage: "The move stopped. {{inputs.failure}}"
      }
    },
    {
      outputs: {
        event: "toolFailed",
        failureMessage: "The move stopped. {{inputs.report.failed}} Already done: {{inputs.report.done}}"
      }
    }
  ]
};

// process:lib/standins.ts
var table = standins_default;
async function readText(call, path) {
  const dec = new TextDecoder();
  let out = "";
  let any = false;
  try {
    for await (const chunk of call.files.read(path.startsWith("/") ? path : `/${path}`)) {
      out += dec.decode(chunk, { stream: true });
      any = true;
    }
  } catch {
    return void 0;
  }
  return any ? out : void 0;
}
function holds(matcher, value) {
  if (matcher && typeof matcher === "object" && !Array.isArray(matcher)) {
    const m = matcher;
    const keys = Object.keys(m);
    if (keys.length === 1 && keys[0] === "absent") return (value === void 0 || value === null || value === "") === Boolean(m.absent);
    if (keys.length === 1 && keys[0] === "contains") return typeof value === "string" && value.includes(String(m.contains));
    if (keys.length === 1 && keys[0] === "matches") return typeof value === "string" && new RegExp(String(m.matches)).test(value);
  }
  return JSON.stringify(matcher) === JSON.stringify(value);
}
function lookup(scope, path) {
  let v = scope;
  for (const part of path.split(".")) v = v && typeof v === "object" ? v[part] : void 0;
  return v;
}
function fill(v, scope) {
  if (typeof v === "string") {
    const whole = /^\{\{\s*([\w.]+)\s*\}\}$/.exec(v);
    if (whole) return lookup(scope, whole[1]);
    return v.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, p) => {
      const x = lookup(scope, p);
      return x === void 0 ? "" : typeof x === "string" ? x : JSON.stringify(x);
    });
  }
  if (Array.isArray(v)) return v.map((x) => fill(x, scope));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, scope)]));
  return v;
}
function ancestorInputs(prompt) {
  const out = {};
  const section = /## Where this state sits\n([\s\S]*?)(?:\n## |$)/.exec(prompt ?? "")?.[1] ?? "";
  for (const line of section.split("\n")) {
    const m = /^ {2}- variable `([^`]+)` = (.*)$/.exec(line);
    if (!m) continue;
    const rest = m[2];
    const ends = [...rest.matchAll(/ — /g)].map((x) => x.index).concat(rest.length);
    for (const at of ends)
      try {
        out[m[1]] = JSON.parse(rest.slice(0, at));
        break;
      } catch {
      }
  }
  return out;
}
function play(state) {
  return async (call, options = { signal: new AbortController().signal }) => {
    const reason = call.previousReason ?? call.enteredReason ?? "";
    const visit = Number(call.source?.visit ?? 1);
    const inputs = { ...ancestorInputs(call.prompt), ...call.inputs };
    let row;
    for (const r of table[state] ?? []) {
      if (r.attempt !== void 0 && r.attempt !== visit) continue;
      let ok = true;
      for (const [key, matcher] of Object.entries(r.when ?? {})) {
        const value = key === "reason" ? reason : key === "path" ? globalThis.process?.env?.CHECK_PATH : key.startsWith("file:") ? await readText(call, key.slice(5)) : inputs[key];
        if (!holds(matcher, value)) {
          ok = false;
          break;
        }
      }
      if (ok) {
        row = r;
        break;
      }
    }
    if (!row) throw new Error(`standins.json has no row for ${state} (visit ${visit}, reason "${reason.slice(0, 80)}")`);
    const scope = { inputs, reason, visit, ask: [] };
    if (row.fail) throw new Error(String(fill(row.fail, scope)));
    const ask = call.tools.find((t) => t.name === "ask");
    for (const q of row.ask ?? []) {
      if (!ask) throw new Error(`${state} has no ask tool`);
      scope.ask.push(await ask.run(fill(q, scope), options));
    }
    for (const [path, text] of Object.entries(row.files ?? {}))
      await call.files.write(path.startsWith("/") ? path : `/${path}`, [new TextEncoder().encode(String(fill(text, scope)))]);
    return { outputs: fill(row.outputs ?? {}, scope), summary: row.summary ?? `${state}: standins.json row played.` };
  };
}

// process:scripted/index.ts
var CheckLabelMapping = play("CheckLabelMapping");
var InterpretRequest = play("InterpretRequest");
var ResolveItem = play("ResolveItem");
var ReportStop = play("ReportStop");
var CollectAttention = play("CollectAttention");
var TellNothingFound = play("TellNothingFound");
var TellNotUnderstood = play("TellNotUnderstood");
var CollectReady = play("CollectReady");
var ShowReady = play("ShowReady");
var ReportListFailure = play("ReportListFailure");
var ReadItem = play("ReadItem");
var KeepNamedRole = play("KeepNamedRole");
var ReadPriorNotes = play("ReadPriorNotes");
var SetNeedsTriage = play("SetNeedsTriage");
var PresentUpdatedPicture = play("PresentUpdatedPicture");
var ExploreCodebase = play("ExploreCodebase");
var CheckRedundancy = play("CheckRedundancy");
var CheckPriorRejection = play("CheckPriorRejection");
var ReportGatherFailure = play("ReportGatherFailure");
var GiveRecommendation = play("GiveRecommendation");
var AnalyseFurther = play("AnalyseFurther");
var ReportAnalysisFailure = play("ReportAnalysisFailure");
var PickCheck = play("PickCheck");
var ReproduceBug = play("ReproduceBug");
var CheckDiff = play("CheckDiff");
var CheckCurrentBehaviour = play("CheckCurrentBehaviour");
var ReportResult = play("ReportResult");
var ReportCheckFailure = play("ReportCheckFailure");
var DecideGrilling = play("DecideGrilling");
var LoadSkills = play("LoadSkills");
var AskRound = play("AskRound");
var RecordDecisions = play("RecordDecisions");
var AssessShape = play("AssessShape");
var ReportGrilling = play("ReportGrilling");
var ReportGrillingFailure = play("ReportGrillingFailure");
var CheckDetails = play("CheckDetails");
var CheckMove = play("CheckMove");
var PickOutcome = play("PickOutcome");
var WriteAgentBrief = play("WriteAgentBrief");
var WriteHumanBrief = play("WriteHumanBrief");
var WriteTriageNotes = play("WriteTriageNotes");
var NoteProgress = play("NoteProgress");
var PointToImplementation = play("PointToImplementation");
var ExplainRejection = play("ExplainRejection");
var RecordRejection = play("RecordRejection");
var PostComment = play("PostComment");
var SetLabels = play("SetLabels");
var CloseItem = play("CloseItem");
var ReportApplyFailure = play("ReportApplyFailure");
var PlanChange = play("PlanChange");
var DraftChange = play("DraftChange");
var ApplyChange = play("ApplyChange");
var TellOverrideFailure = play("TellOverrideFailure");

// process:__entry__.ts
var triggers = {};
var handlers = {};
var exits = {};
var cleanups = {};
var scripted = { ...scripted_exports };
export {
  cleanups,
  exits,
  handlers,
  scripted,
  triggers
};
