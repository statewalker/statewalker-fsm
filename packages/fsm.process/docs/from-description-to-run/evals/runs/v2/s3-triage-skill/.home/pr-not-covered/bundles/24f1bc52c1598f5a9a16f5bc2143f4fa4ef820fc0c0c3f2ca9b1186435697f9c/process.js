var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// process:scripted/index.ts
var scripted_exports = {};
__export(scripted_exports, {
  AnnounceMove: () => AnnounceMove,
  ApplyRoles: () => ApplyRoles,
  AskRound: () => AskRound,
  CheckCodebase: () => CheckCodebase,
  CheckMove: () => CheckMove,
  CheckPicture: () => CheckPicture,
  CheckPullRequest: () => CheckPullRequest,
  CheckSetup: () => CheckSetup,
  ChooseCheck: () => ChooseCheck,
  ClassifyOutcome: () => ClassifyOutcome,
  CloseItem: () => CloseItem,
  EnterTriage: () => EnterTriage,
  InterpretRequest: () => InterpretRequest,
  PostComment: () => PostComment,
  PresentUpdatedPicture: () => PresentUpdatedPicture,
  ProposeGrilling: () => ProposeGrilling,
  QueryItems: () => QueryItems,
  ReadItem: () => ReadItem,
  ReadItemToMove: () => ReadItemToMove,
  Recommend: () => Recommend,
  RecordDecisions: () => RecordDecisions,
  ReproduceBug: () => ReproduceBug,
  ResolveItem: () => ResolveItem,
  ReviseEarlierRecord: () => ReviseEarlierRecord,
  StartGrilling: () => StartGrilling,
  WriteBrief: () => WriteBrief,
  WriteProgressNote: () => WriteProgressNote,
  WriteRejectionRecord: () => WriteRejectionRecord,
  WriteTriageNotes: () => WriteTriageNotes,
  WriteWontfixComment: () => WriteWontfixComment
});

// process:scripted/standins.json
var standins_default = {
  CheckSetup: [
    {
      when: {
        labelMapping: {
          absent: true
        }
      },
      outputs: {
        event: "mappingMissing",
        maintainerMessage: "The label mapping is missing. Run /setup-matt-pocock-skills, then ask again. Nothing was changed."
      }
    },
    {
      when: {
        trackerConfigPath: {
          matches: "missing"
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The issue-tracker config could not be read at {{inputs.trackerConfigPath}}. Nothing was changed."
      }
    },
    {
      when: {
        trackerConfigPath: {
          matches: "no-prs"
        }
      },
      outputs: {
        event: "setupReady",
        trackerConfig: {
          tracker: "gh, the GitHub CLI, on the repository acme/editor",
          prsCovered: false,
          externalPrs: "PRs whose author is not a member of the organisation",
          numberResolution: "try the issue first, then the PR"
        }
      }
    },
    {
      outputs: {
        event: "setupReady",
        trackerConfig: {
          tracker: "gh, the GitHub CLI, on the repository acme/editor",
          prsCovered: true,
          externalPrs: "PRs whose author is not a member of the organisation",
          numberResolution: "try the issue first, then the PR"
        }
      }
    }
  ],
  InterpretRequest: [
    {
      when: {
        request: {
          matches: "needs my attention"
        }
      },
      outputs: {
        event: "listAsked",
        requestKind: "attention-list",
        itemNamed: "",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "ready for agents"
        }
      },
      outputs: {
        event: "listAsked",
        requestKind: "ready-for-agent-list",
        itemNamed: "",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #42(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#42",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #7(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#7",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #8(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#8",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #9(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#9",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #12(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#12",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #14(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#14",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #13(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#13",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #30(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#30",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #31(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#31",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #32(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#32",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #51(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#51",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #52(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#52",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #53(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#53",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #60(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#60",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #70(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#70",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #89(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#89",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #90(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#90",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #92(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#92",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #93(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#93",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #94(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#94",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #95(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#95",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #96(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#96",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #97(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#97",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #98(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#98",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #91(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#91",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Let's look at #99(?!\\d)"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "look-at-item",
        itemNamed: "#99",
        requestedState: ""
      }
    },
    {
      when: {
        request: {
          matches: "^Move #42 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#42",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #42 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#42",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #42 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#42",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #42 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#42",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #42 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#42",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #7 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#7",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #7 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#7",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #7 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#7",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #7 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#7",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #7 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#7",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #13 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#13",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #13 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#13",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #13 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#13",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #13 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#13",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #13 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#13",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #14 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#14",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #14 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#14",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #14 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#14",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #14 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#14",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #14 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#14",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #32 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#32",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #32 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#32",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #32 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#32",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #32 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#32",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #32 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#32",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #51 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#51",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #51 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#51",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #51 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#51",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #51 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#51",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #51 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#51",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #60 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#60",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #60 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#60",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #60 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#60",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #60 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#60",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #60 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#60",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #98 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#98",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #98 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#98",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #98 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#98",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #98 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#98",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #98 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#98",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #90 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#90",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #90 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#90",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #90 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#90",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #90 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#90",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #90 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#90",
        requestedState: "wontfix"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #91 to needs-triage"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#91",
        requestedState: "needs-triage"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #91 to needs-info"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#91",
        requestedState: "needs-info"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #91 to ready-for-agent"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#91",
        requestedState: "ready-for-agent"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #91 to ready-for-human"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#91",
        requestedState: "ready-for-human"
      }
    },
    {
      when: {
        request: {
          matches: "^Move #91 to wontfix"
        }
      },
      outputs: {
        event: "itemNamed",
        requestKind: "move-item",
        itemNamed: "#91",
        requestedState: "wontfix"
      }
    },
    {
      outputs: {
        event: "notHandled",
        requestKind: "other",
        itemNamed: "",
        requestedState: "",
        maintainerMessage: "Triage does not handle this request: it names neither one of the two lists, nor one item to look at, nor one item with the state role to move it to. Nothing was changed."
      }
    }
  ],
  ResolveItem: [
    {
      when: {
        itemNamed: "#99"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The tracker has no item {{inputs.itemNamed}}. Nothing was changed."
      }
    },
    {
      when: {
        itemNamed: {
          matches: "^#(51|52|53|95)$"
        },
        trackerConfigPath: {
          matches: "no-prs"
        }
      },
      outputs: {
        event: "prNotCovered",
        itemRef: "{{inputs.itemNamed}}",
        itemType: "pr",
        maintainerMessage: "{{inputs.itemNamed}} is a PR, and PRs are not covered in this repo. Nothing was changed."
      }
    },
    {
      when: {
        itemNamed: {
          matches: "^#(51|52|53|95)$"
        },
        requestKind: "look-at-item"
      },
      outputs: {
        event: "itemToAssess",
        itemRef: "{{inputs.itemNamed}}",
        itemType: "pr"
      }
    },
    {
      when: {
        itemNamed: {
          matches: "^#(51|52|53|95)$"
        }
      },
      outputs: {
        event: "itemToMove",
        itemRef: "{{inputs.itemNamed}}",
        itemType: "pr"
      }
    },
    {
      when: {
        requestKind: "look-at-item"
      },
      outputs: {
        event: "itemToAssess",
        itemRef: "{{inputs.itemNamed}}",
        itemType: "issue"
      }
    },
    {
      when: {},
      outputs: {
        event: "itemToMove",
        itemRef: "{{inputs.itemNamed}}",
        itemType: "issue"
      }
    }
  ],
  QueryItems: [
    {
      when: {
        trackerConfigPath: {
          matches: "offline"
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The query to the issue tracker failed. Nothing was changed."
      }
    },
    {
      when: {
        requestKind: "ready-for-agent-list",
        trackerConfigPath: {
          matches: "empty"
        }
      },
      outputs: {
        event: "readyListed",
        readyItems: []
      }
    },
    {
      when: {
        requestKind: "ready-for-agent-list",
        trackerConfigPath: {
          matches: "no-prs"
        }
      },
      outputs: {
        event: "readyListed",
        readyItems: [
          {
            ref: "#20",
            type: "issue",
            opened: "2025-12-30",
            summary: "Show the word count."
          }
        ]
      }
    },
    {
      when: {
        requestKind: "ready-for-agent-list"
      },
      outputs: {
        event: "readyListed",
        readyItems: [
          {
            ref: "#21",
            type: "pr",
            opened: "2026-01-11",
            summary: "Sort the tags, one step left on the diff."
          },
          {
            ref: "#20",
            type: "issue",
            opened: "2025-12-30",
            summary: "Show the word count."
          }
        ]
      }
    },
    {
      when: {
        trackerConfigPath: {
          matches: "empty"
        }
      },
      outputs: {
        event: "attentionEmpty",
        attentionItems: [],
        maintainerMessage: "Nothing needs attention."
      }
    },
    {
      when: {
        trackerConfigPath: {
          matches: "no-prs"
        }
      },
      outputs: {
        event: "attentionFound",
        attentionItems: [
          {
            ref: "#42",
            type: "issue",
            opened: "2026-01-12",
            summary: "Export the report as CSV.",
            bucket: "needs-triage"
          },
          {
            ref: "#7",
            type: "issue",
            opened: "2026-01-03",
            summary: "Login fails with a plus sign in the email.",
            bucket: "unlabeled"
          },
          {
            ref: "#8",
            type: "issue",
            opened: "2026-01-08",
            summary: "Crash on start.",
            bucket: "needs-triage"
          },
          {
            ref: "#12",
            type: "issue",
            opened: "2025-12-02",
            summary: "Dark theme for the editor.",
            bucket: "needs-info"
          }
        ]
      }
    },
    {
      outputs: {
        event: "attentionFound",
        attentionItems: [
          {
            ref: "#42",
            type: "issue",
            opened: "2026-01-12",
            summary: "Export the report as CSV.",
            bucket: "needs-triage"
          },
          {
            ref: "#7",
            type: "issue",
            opened: "2026-01-03",
            summary: "Login fails with a plus sign in the email.",
            bucket: "unlabeled"
          },
          {
            ref: "#51",
            type: "pr",
            opened: "2026-01-18",
            summary: "Retry failed uploads.",
            bucket: "needs-triage"
          },
          {
            ref: "#8",
            type: "issue",
            opened: "2026-01-08",
            summary: "Crash on start.",
            bucket: "needs-triage"
          },
          {
            ref: "#12",
            type: "issue",
            opened: "2025-12-02",
            summary: "Dark theme for the editor.",
            bucket: "needs-info"
          }
        ]
      }
    }
  ],
  ReadItem: [
    {
      when: {
        itemRef: "#91"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "{{inputs.itemRef}} could not be read from the tracker. Nothing was changed."
      }
    },
    {
      when: {
        itemRef: "#42"
      },
      files: {
        "item.md": "# #42 Export the report as CSV\n\nIssue by robin, opened 2026-01-12, open. Labels: needs-triage, enhancement.\n\nPlease let me export the monthly report as CSV.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Export the report as CSV",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#7"
      },
      files: {
        "item.md": '# #7 Login fails with a plus sign in the email\n\nIssue by robin, opened 2026-01-03, open. Labels: none.\n\n1. Sign up as a+b@example.org. 2. Log in. Login fails with "unknown user".\n'
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Login fails with a plus sign in the email",
        itemWasClosed: false,
        stateRoles: [],
        categoryRoles: [],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#8"
      },
      files: {
        "item.md": "# #8 Crash on start\n\nIssue by robin, opened 2026-01-08, open. Labels: needs-triage, bug.\n\n1. Start the app twice. It crashes.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Crash on start",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#9"
      },
      files: {
        "item.md": "# #9 It is slow sometimes\n\nIssue by robin, opened 2026-01-09, open. Labels: needs-triage, bug.\n\nThe app is slow sometimes.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "It is slow sometimes",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#12"
      },
      files: {
        "item.md": "# #12 Dark theme for the editor\n\nIssue by robin, opened 2025-12-02, open. Labels: needs-info, enhancement.\n\nA dark theme would help at night. Later comment by robin: yes, follow the system setting.\n\n## Comments\n\n## Triage Notes\n\n**What we've established so far:**\n\n- The theme applies to the editor pane only.\n\n**What we still need from you (@robin):**\n\n- Should the theme follow the system setting?\n- Which contrast ratio do you need?\n\n### robin, 2026-01-20\n\nYes, it should follow the system setting.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Dark theme for the editor",
        itemWasClosed: false,
        stateRoles: [
          "needs-info"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "## Triage Notes\n\n**What we've established so far:**\n\n- The theme applies to the editor pane only.\n\n**What we still need from you (@robin):**\n\n- Should the theme follow the system setting?\n- Which contrast ratio do you need?\n",
        reporterReplied: true
      }
    },
    {
      when: {
        itemRef: "#14"
      },
      files: {
        "item.md": "# #14 Print preview is blank\n\nIssue by robin, opened 2025-12-09, open. Labels: needs-info, bug.\n\n1. Open a file. 2. Choose print preview. It is blank.\n\n## Comments\n\n## Triage Notes\n\n**What we've established so far:**\n\n- The preview is blank on one machine.\n\n**What we still need from you (@robin):**\n\n- Which printer driver do you use?\n- Which version of the app do you run?\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Print preview is blank",
        itemWasClosed: false,
        stateRoles: [
          "needs-info"
        ],
        categoryRoles: [
          "bug"
        ],
        priorNotes: "## Triage Notes\n\n**What we've established so far:**\n\n- The preview is blank on one machine.\n\n**What we still need from you (@robin):**\n\n- Which printer driver do you use?\n- Which version of the app do you run?\n",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#13"
      },
      files: {
        "item.md": "# #13 Keep the window size\n\nIssue by robin, opened 2025-12-20, open. Labels: needs-info, ready-for-agent, enhancement.\n\nThe window should reopen at its last size.\n"
      },
      outputs: {
        event: "rolesConflict",
        itemType: "issue",
        itemTitle: "Keep the window size",
        itemWasClosed: false,
        stateRoles: [
          "needs-info",
          "ready-for-agent"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#30"
      },
      files: {
        "item.md": "# #30 Keyboard shortcut to save\n\nIssue by robin, opened 2026-01-15, open. Labels: needs-triage, enhancement.\n\nLet me save with a keyboard shortcut.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Keyboard shortcut to save",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#31"
      },
      files: {
        "item.md": "# #31 Third-party plugins\n\nIssue by robin, opened 2026-01-16, open. Labels: needs-triage, enhancement.\n\nLet others extend the editor with plugins.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Third-party plugins",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#32"
      },
      files: {
        "item.md": "# #32 Undo loses the cursor\n\nIssue by robin, opened 2026-01-17, open. Labels: needs-triage, bug, enhancement.\n\n1. Type. 2. Undo. The cursor jumps to the top.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Undo loses the cursor",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug",
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#51"
      },
      files: {
        "item.md": "# #51 Retry failed uploads\n\nPR by robin, opened 2026-01-18, open. Labels: needs-triage, enhancement.\n\nRetries an upload three times. Diff: src/upload.ts.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "pr",
        itemTitle: "Retry failed uploads",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#52"
      },
      files: {
        "item.md": "# #52 Fix the date format\n\nPR by robin, opened 2026-01-19, open. Labels: needs-triage, bug.\n\nShows ISO dates. Diff: src/date.ts.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "pr",
        itemTitle: "Fix the date format",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#53"
      },
      files: {
        "item.md": "# #53 Misc improvements\n\nPR by robin, opened 2026-01-20, open. Labels: needs-triage, enhancement.\n\nSome improvements. Diff: src/misc.ts.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "pr",
        itemTitle: "Misc improvements",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#60"
      },
      files: {
        "item.md": "# #60 Offline mode\n\nIssue by robin, opened 2025-10-01, closed. Labels: wontfix, enhancement.\n\nWork without a connection.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Offline mode",
        itemWasClosed: true,
        stateRoles: [
          "wontfix"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#70"
      },
      files: {
        "item.md": "# #70 Share a document by link\n\nIssue by robin, opened 2026-01-21, open. Labels: needs-triage, enhancement.\n\nCreate a link that opens the document.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Share a document by link",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#89"
      },
      files: {
        "item.md": "# #89 Locked thread\n\nIssue by robin, opened 2026-01-22, open. Labels: needs-triage, bug.\n\nThe thread is locked: it cannot be closed.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Locked thread",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#90"
      },
      files: {
        "item.md": "# #90 Label protected\n\nIssue by robin, opened 2026-01-23, open. Labels: needs-triage, enhancement.\n\nThe labels of this item are protected.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Label protected",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#92"
      },
      files: {
        "item.md": "# #92 Label protected, untriaged\n\nIssue by robin, opened 2026-01-24, open. Labels: enhancement.\n\nThe labels of this item are protected.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Label protected, untriaged",
        itemWasClosed: false,
        stateRoles: [],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#93"
      },
      files: {
        "item.md": "# #93 Rename the module\n\nIssue by robin, opened 2026-01-25, open. Labels: needs-triage, enhancement.\n\nRename the module core to kernel.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Rename the module",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#94"
      },
      files: {
        "item.md": "# #94 Build fails offline\n\nIssue by robin, opened 2026-01-26, open. Labels: needs-triage, bug.\n\n1. Disconnect. 2. Build. It fails.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Build fails offline",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#95"
      },
      files: {
        "item.md": "# #95 Update the lock file\n\nPR by robin, opened 2026-01-27, open. Labels: needs-triage, enhancement.\n\nUpdates the lock file. Its branch is gone.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "pr",
        itemTitle: "Update the lock file",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#96"
      },
      files: {
        "item.md": "# #96 Tabs in the sidebar\n\nIssue by robin, opened 2026-01-28, open. Labels: needs-triage, enhancement.\n\nTabs would be nice.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Tabs in the sidebar",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#97"
      },
      files: {
        "item.md": "# #97 Name the workspace\n\nIssue by robin, opened 2026-01-29, open. Labels: needs-triage, enhancement.\n\nLet me name a workspace.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Name the workspace",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    },
    {
      when: {
        itemRef: "#98"
      },
      files: {
        "item.md": "# #98 Comments disabled\n\nIssue by robin, opened 2026-01-30, open. Labels: needs-triage, enhancement.\n\nComments are disabled on this item.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Comments disabled",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ],
        priorNotes: "",
        reporterReplied: false
      }
    }
  ],
  EnterTriage: [
    {
      when: {
        itemRef: "#92"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The label needs-triage could not be put on {{inputs.itemRef}}. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        priorNotes: {
          matches: "\\S"
        },
        heldState: "unlabeled"
      },
      outputs: {
        event: "notesFound",
        currentState: "needs-triage"
      }
    },
    {
      when: {
        priorNotes: {
          matches: "\\S"
        },
        heldState: "needs-info",
        reporterReplied: true
      },
      outputs: {
        event: "notesFound",
        currentState: "needs-triage"
      }
    },
    {
      when: {
        priorNotes: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "notesFound",
        currentState: "{{inputs.heldState}}"
      }
    },
    {
      when: {
        heldState: "unlabeled"
      },
      outputs: {
        event: "noNotes",
        currentState: "needs-triage"
      }
    },
    {
      when: {
        heldState: "needs-info",
        reporterReplied: true
      },
      outputs: {
        event: "noNotes",
        currentState: "needs-triage"
      }
    },
    {
      when: {},
      outputs: {
        event: "noNotes",
        currentState: "{{inputs.heldState}}"
      }
    }
  ],
  PresentUpdatedPicture: [
    {
      when: {
        priorNotes: {
          contains: "system setting"
        }
      },
      outputs: {
        event: "pictureShown",
        updatedPicture: {
          established: [
            "The theme applies to the editor pane only.",
            "The theme follows the system setting."
          ],
          answered: [
            "Should the theme follow the system setting? Yes."
          ],
          open: [
            "Which contrast ratio do you need?"
          ]
        }
      }
    },
    {
      outputs: {
        event: "pictureShown",
        updatedPicture: {
          established: [
            "The preview is blank on one machine."
          ],
          answered: [],
          open: [
            "Which printer driver do you use?",
            "Which version of the app do you run?"
          ]
        }
      }
    }
  ],
  CheckCodebase: [
    {
      when: {
        "file:item.md": {
          contains: "# #93 "
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The codebase at {{inputs.repoPath}} could not be read. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #30 "
        }
      },
      outputs: {
        event: "checksDone",
        codebaseSummary: "Shortcuts are bound in src/keys.ts; Ctrl+S already saves.",
        alreadyImplemented: true,
        lookedIn: "src/ and docs/, by the domain concepts of the request.",
        implementedAt: "src/keys.ts, bindSave()",
        priorRejections: []
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #31 "
        }
      },
      outputs: {
        event: "checksDone",
        codebaseSummary: "The editor has no extension points; src/editor.ts builds its commands in one list.",
        alreadyImplemented: false,
        lookedIn: "src/ and docs/, by the domain concepts of the request.",
        implementedAt: "",
        priorRejections: [
          {
            record: ".out-of-scope/plugin-system.md",
            resemblance: "It rejected loading third-party code into the editor."
          }
        ]
      }
    },
    {
      when: {},
      outputs: {
        event: "checksDone",
        codebaseSummary: "The request touches one module under src/; nothing in it does what is asked yet.",
        alreadyImplemented: false,
        lookedIn: "src/ and docs/, by the domain concepts of the request.",
        implementedAt: "",
        priorRejections: []
      }
    }
  ],
  Recommend: [
    {
      when: {
        alreadyImplemented: true
      },
      outputs: {
        event: "recommended",
        recommendedCategory: "enhancement",
        recommendedState: "wontfix",
        recommendation: "I recommend enhancement and wontfix: it is already implemented. {{inputs.codebaseSummary}} I looked in {{inputs.lookedIn}}"
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #31 "
        }
      },
      outputs: {
        event: "recommended",
        recommendedCategory: "enhancement",
        recommendedState: "wontfix",
        recommendation: "I recommend enhancement and wontfix: it resembles the rejection in .out-of-scope/plugin-system.md. {{inputs.codebaseSummary}}"
      }
    },
    {
      when: {
        categoryRoles: [
          "bug",
          "enhancement"
        ]
      },
      outputs: {
        event: "recommended",
        recommendedCategory: "bug",
        recommendedState: "ready-for-agent",
        recommendation: "The item carries both categories: which one holds? I recommend bug, and ready-for-agent. {{inputs.codebaseSummary}}"
      }
    },
    {
      when: {
        categoryRoles: []
      },
      outputs: {
        event: "recommended",
        recommendedCategory: "bug",
        recommendedState: "ready-for-agent",
        recommendation: "The item carries no category: which one holds? I recommend bug, and ready-for-agent. {{inputs.codebaseSummary}}"
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ]
      },
      outputs: {
        event: "recommended",
        recommendedCategory: "bug",
        recommendedState: "ready-for-agent",
        recommendation: "I recommend bug and ready-for-agent: the report describes something broken. {{inputs.codebaseSummary}}"
      }
    },
    {
      when: {
        itemType: "pr"
      },
      outputs: {
        event: "recommended",
        recommendedCategory: "enhancement",
        recommendedState: "ready-for-human",
        recommendation: "I recommend enhancement and ready-for-human: a human can merge it once the claim is confirmed. {{inputs.codebaseSummary}}"
      }
    },
    {
      when: {},
      outputs: {
        event: "recommended",
        recommendedCategory: "enhancement",
        recommendedState: "ready-for-agent",
        recommendation: "I recommend enhancement and ready-for-agent: the request is small and clear in its aim. {{inputs.codebaseSummary}}"
      }
    }
  ],
  ChooseCheck: [
    {
      when: {
        itemType: "pr"
      },
      outputs: {
        event: "isPullRequest",
        claimToCheck: "The diff of {{inputs.itemRef}} does what its description says."
      }
    },
    {
      outputs: {
        event: "isBugIssue",
        claimToCheck: "{{inputs.itemRef}}: the reported behavior appears when the reporter's steps are followed."
      }
    }
  ],
  ReproduceBug: [
    {
      when: {
        itemRef: "#94"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The build commands could not be run at all. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        itemRef: "#8"
      },
      outputs: {
        event: "bugChecked",
        verificationResult: "failed",
        verificationReport: "Started the app twice as described; it did not crash.",
        codePath: "",
        missingDetail: ""
      }
    },
    {
      when: {
        itemRef: "#9"
      },
      outputs: {
        event: "bugChecked",
        verificationResult: "insufficient-detail",
        verificationReport: "There are no steps to follow.",
        codePath: "",
        missingDetail: "Which action is slow, and on which version of the app."
      }
    },
    {
      when: {
        itemRef: "#14"
      },
      outputs: {
        event: "bugChecked",
        verificationResult: "insufficient-detail",
        verificationReport: "The preview is not blank here; it depends on the printer driver.",
        codePath: "",
        missingDetail: "Which printer driver and which version of the app the reporter uses."
      }
    },
    {
      when: {
        itemRef: "#7"
      },
      outputs: {
        event: "bugChecked",
        verificationResult: "confirmed",
        verificationReport: 'Signed up as a+b@example.org and logged in: the login failed with "unknown user".',
        codePath: "src/login.ts, normalizeEmail()",
        missingDetail: ""
      }
    },
    {
      when: {},
      outputs: {
        event: "bugChecked",
        verificationResult: "confirmed",
        verificationReport: "Followed the reporter's steps; the behavior appeared as described.",
        codePath: "src/editor.ts, applyChange()",
        missingDetail: ""
      }
    }
  ],
  CheckPullRequest: [
    {
      when: {
        itemRef: "#95"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The branch of {{inputs.itemRef}} could not be checked out. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        itemRef: "#52"
      },
      outputs: {
        event: "pullRequestChecked",
        verificationResult: "failed",
        verificationReport: "Ran the date tests on the PR: dates still show as 01/02/2026, not as ISO dates.",
        codePath: "",
        missingDetail: ""
      }
    },
    {
      when: {
        itemRef: "#53"
      },
      outputs: {
        event: "pullRequestChecked",
        verificationResult: "insufficient-detail",
        verificationReport: "The PR does not say what it improves.",
        codePath: "",
        missingDetail: "What the change is meant to do, and how to see it."
      }
    },
    {
      when: {},
      outputs: {
        event: "pullRequestChecked",
        verificationResult: "confirmed",
        verificationReport: "Checked the PR out and ran its tests: a failed upload is tried three times.",
        codePath: "src/upload.ts, retry()",
        missingDetail: ""
      }
    }
  ],
  ProposeGrilling: [
    {
      when: {
        "file:item.md": {
          contains: "# #42 "
        }
      },
      outputs: {
        event: "grillingProposed",
        openQuestions: [
          "Which columns does the export hold?",
          "Which separator is used?"
        ],
        grillingProposal: "The columns and the separator are not said; two questions would settle them. I propose to grill the request."
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #70 "
        }
      },
      outputs: {
        event: "grillingProposed",
        openQuestions: [
          "Who may open the link?"
        ],
        grillingProposal: "It is not said who may open the link. I propose to grill the request."
      }
    },
    {
      when: {
        "file:item.md": {
          matches: "^# #(96|97) "
        }
      },
      outputs: {
        event: "grillingProposed",
        openQuestions: [
          "What is the aim of the request?"
        ],
        grillingProposal: "The aim is not said. I propose to grill the request."
      }
    },
    {
      when: {
        directionNote: {
          matches: "[Gg]rill"
        }
      },
      outputs: {
        event: "grillingProposed",
        openQuestions: [
          "What does the maintainer want settled first?"
        ],
        grillingProposal: "You asked for grilling."
      }
    },
    {
      when: {
        verificationResult: "insufficient-detail"
      },
      outputs: {
        event: "noGrillingNeeded",
        openQuestions: [
          "{{inputs.missingDetail}}"
        ],
        grillingProposal: "No grilling is needed: only the reporter can say what is missing."
      }
    },
    {
      when: {
        updatedPicture: {
          absent: true
        }
      },
      outputs: {
        event: "noGrillingNeeded",
        openQuestions: [],
        grillingProposal: "No grilling is needed: the request is clear enough for your direction."
      }
    },
    {
      outputs: {
        event: "noGrillingNeeded",
        openQuestions: "{{inputs.updatedPicture.open}}",
        grillingProposal: "No grilling is needed: the open questions do not stand in the way of your direction."
      }
    }
  ],
  StartGrilling: [
    {
      when: {
        itemRef: "#96"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The call to the skill domain-modeling failed. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      outputs: {
        event: "skillsReady",
        grillingGuide: "grilling: ask one round at a time, only questions whose answer changes the work, and propose an answer to each. domain-modeling: name each concept once, use the glossary's term, record a new or sharpened term in GLOSSARY.md and a decision in an ADR."
      }
    }
  ],
  AskRound: [
    {
      when: {
        whatIsMissing: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "roundAsked",
        roundQuestions: [
          "You said this is still missing: {{inputs.whatIsMissing}} What do you decide?"
        ]
      }
    },
    {
      attempt: 1,
      outputs: {
        event: "roundAsked",
        roundQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      outputs: {
        event: "roundAsked",
        roundQuestions: [
          "Does the export keep the order of the report?"
        ]
      }
    }
  ],
  RecordDecisions: [
    {
      when: {
        "file:item.md": {
          contains: "# #97 "
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "GLOSSARY.md could not be written. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        grillingStopped: true,
        outcomeNamed: true,
        roundAnswers: ""
      },
      outputs: {
        event: "stoppedWithOutcome",
        filesUpdated: [],
        inShape: false,
        decisionSummary: "",
        grillingDecisions: "{{inputs.grillingDecisions}}",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        grillingStopped: true,
        roundAnswers: ""
      },
      outputs: {
        event: "stoppedWithoutOutcome",
        filesUpdated: [],
        inShape: false,
        decisionSummary: "",
        grillingDecisions: "{{inputs.grillingDecisions}}",
        openQuestions: "{{inputs.openQuestions}}"
      }
    },
    {
      when: {
        grillingStopped: true,
        outcomeNamed: true
      },
      outputs: {
        event: "stoppedWithOutcome",
        filesUpdated: [
          "GLOSSARY.md"
        ],
        inShape: false,
        decisionSummary: "",
        grillingDecisions: [
          "Round answered: {{inputs.roundAnswers}}"
        ],
        openQuestions: []
      }
    },
    {
      when: {
        grillingStopped: true
      },
      outputs: {
        event: "stoppedWithoutOutcome",
        filesUpdated: [
          "GLOSSARY.md"
        ],
        inShape: false,
        decisionSummary: "",
        grillingDecisions: [
          "Round answered: {{inputs.roundAnswers}}"
        ],
        openQuestions: []
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #42 "
        }
      },
      attempt: 1,
      outputs: {
        event: "moreToAsk",
        filesUpdated: [
          "GLOSSARY.md"
        ],
        inShape: false,
        decisionSummary: "",
        grillingDecisions: [
          "The export holds the columns of the report ({{inputs.roundAnswers}})"
        ],
        openQuestions: [
          "Does the export keep the order of the report?"
        ]
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #42 "
        }
      },
      outputs: {
        event: "finishProposed",
        filesUpdated: [
          "GLOSSARY.md",
          "docs/adr/0007-csv-export.md"
        ],
        inShape: true,
        decisionSummary: "The CSV export is settled: its columns, its separator and its order. I propose to finish.",
        grillingDecisions: [
          "The export holds the columns of the report.",
          "Last round: {{inputs.roundAnswers}}"
        ],
        openQuestions: []
      }
    },
    {
      when: {},
      outputs: {
        event: "finishProposed",
        filesUpdated: [
          "GLOSSARY.md"
        ],
        inShape: true,
        decisionSummary: "The open question is settled: {{inputs.roundAnswers}} I propose to finish.",
        grillingDecisions: [
          "Round answered: {{inputs.roundAnswers}}"
        ],
        openQuestions: []
      }
    }
  ],
  CheckPicture: [
    {
      when: {
        "file:item.md": {
          contains: "# #70 "
        },
        grillingDecisions: []
      },
      outputs: {
        event: "pictureUnchanged",
        whatChanged: "",
        recommendedOutcome: ""
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #70 "
        }
      },
      outputs: {
        event: "pictureChanged",
        whatChanged: "A link anyone can open needs a decision on access that an agent cannot take; I now recommend ready-for-human.",
        recommendedOutcome: "ready-for-human"
      }
    },
    {
      outputs: {
        event: "pictureUnchanged",
        whatChanged: "",
        recommendedOutcome: ""
      }
    }
  ],
  ReadItemToMove: [
    {
      when: {
        itemRef: "#91"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "{{inputs.itemRef}} could not be read from the tracker. Nothing was changed."
      }
    },
    {
      when: {
        "file:item.md": {
          matches: "."
        }
      },
      outputs: {
        event: "itemRead",
        itemType: "{{inputs.itemType}}",
        itemTitle: "{{inputs.itemTitle}}",
        itemWasClosed: "{{inputs.itemWasClosed}}",
        stateRoles: "{{inputs.stateRoles}}",
        categoryRoles: "{{inputs.categoryRoles}}"
      }
    },
    {
      when: {
        itemRef: "#42"
      },
      files: {
        "item.md": "# #42 Export the report as CSV\n\nIssue by robin, opened 2026-01-12, open. Labels: needs-triage, enhancement.\n\nPlease let me export the monthly report as CSV.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Export the report as CSV",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ]
      }
    },
    {
      when: {
        itemRef: "#7"
      },
      files: {
        "item.md": '# #7 Login fails with a plus sign in the email\n\nIssue by robin, opened 2026-01-03, open. Labels: none.\n\n1. Sign up as a+b@example.org. 2. Log in. Login fails with "unknown user".\n'
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Login fails with a plus sign in the email",
        itemWasClosed: false,
        stateRoles: [],
        categoryRoles: []
      }
    },
    {
      when: {
        itemRef: "#14"
      },
      files: {
        "item.md": "# #14 Print preview is blank\n\nIssue by robin, opened 2025-12-09, open. Labels: needs-info, bug.\n\n1. Open a file. 2. Choose print preview. It is blank.\n\n## Comments\n\n## Triage Notes\n\n**What we've established so far:**\n\n- The preview is blank on one machine.\n\n**What we still need from you (@robin):**\n\n- Which printer driver do you use?\n- Which version of the app do you run?\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Print preview is blank",
        itemWasClosed: false,
        stateRoles: [
          "needs-info"
        ],
        categoryRoles: [
          "bug"
        ]
      }
    },
    {
      when: {
        itemRef: "#13"
      },
      files: {
        "item.md": "# #13 Keep the window size\n\nIssue by robin, opened 2025-12-20, open. Labels: needs-info, ready-for-agent, enhancement.\n\nThe window should reopen at its last size.\n"
      },
      outputs: {
        event: "rolesConflict",
        itemType: "issue",
        itemTitle: "Keep the window size",
        itemWasClosed: false,
        stateRoles: [
          "needs-info",
          "ready-for-agent"
        ],
        categoryRoles: [
          "enhancement"
        ]
      }
    },
    {
      when: {
        itemRef: "#32"
      },
      files: {
        "item.md": "# #32 Undo loses the cursor\n\nIssue by robin, opened 2026-01-17, open. Labels: needs-triage, bug, enhancement.\n\n1. Type. 2. Undo. The cursor jumps to the top.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Undo loses the cursor",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "bug",
          "enhancement"
        ]
      }
    },
    {
      when: {
        itemRef: "#51"
      },
      files: {
        "item.md": "# #51 Retry failed uploads\n\nPR by robin, opened 2026-01-18, open. Labels: needs-triage, enhancement.\n\nRetries an upload three times. Diff: src/upload.ts.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "pr",
        itemTitle: "Retry failed uploads",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ]
      }
    },
    {
      when: {
        itemRef: "#60"
      },
      files: {
        "item.md": "# #60 Offline mode\n\nIssue by robin, opened 2025-10-01, closed. Labels: wontfix, enhancement.\n\nWork without a connection.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Offline mode",
        itemWasClosed: true,
        stateRoles: [
          "wontfix"
        ],
        categoryRoles: [
          "enhancement"
        ]
      }
    },
    {
      when: {
        itemRef: "#90"
      },
      files: {
        "item.md": "# #90 Label protected\n\nIssue by robin, opened 2026-01-23, open. Labels: needs-triage, enhancement.\n\nThe labels of this item are protected.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Label protected",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ]
      }
    },
    {
      when: {
        itemRef: "#98"
      },
      files: {
        "item.md": "# #98 Comments disabled\n\nIssue by robin, opened 2026-01-30, open. Labels: needs-triage, enhancement.\n\nComments are disabled on this item.\n"
      },
      outputs: {
        event: "itemRead",
        itemType: "issue",
        itemTitle: "Comments disabled",
        itemWasClosed: false,
        stateRoles: [
          "needs-triage"
        ],
        categoryRoles: [
          "enhancement"
        ]
      }
    }
  ],
  CheckMove: [
    {
      when: {
        category: "bug",
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        category: "bug",
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "bug",
        requestedState: "wontfix",
        request: {
          matches: "rejected"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "bug",
        requestedState: "wontfix"
      },
      outputs: {
        event: "reasonMissing",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "bug",
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "briefOpen",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "bug"
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "enhancement",
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        category: "enhancement",
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "enhancement",
        requestedState: "wontfix",
        request: {
          matches: "rejected"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "enhancement",
        requestedState: "wontfix"
      },
      outputs: {
        event: "reasonMissing",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "enhancement",
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "briefOpen",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        category: "enhancement"
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (a )?bug"
        },
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        request: {
          matches: " as (a )?bug"
        },
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: "( as (a )?bug).*rejected|rejected.*( as (a )?bug)"
        },
        requestedState: "wontfix"
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (a )?bug"
        },
        requestedState: "wontfix"
      },
      outputs: {
        event: "reasonMissing",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (a )?bug"
        },
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "briefOpen",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (a )?bug"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (an )?enhancement"
        },
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        request: {
          matches: " as (an )?enhancement"
        },
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: "( as (an )?enhancement).*rejected|rejected.*( as (an )?enhancement)"
        },
        requestedState: "wontfix"
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (an )?enhancement"
        },
        requestedState: "wontfix"
      },
      outputs: {
        event: "reasonMissing",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (an )?enhancement"
        },
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "briefOpen",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        request: {
          matches: " as (an )?enhancement"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ],
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ],
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ],
        requestedState: "wontfix",
        request: {
          matches: "rejected"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ],
        requestedState: "wontfix"
      },
      outputs: {
        event: "reasonMissing",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ],
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "briefOpen",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "bug"
        ]
      },
      outputs: {
        event: "nothingOpen",
        category: "bug",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "enhancement"
        ],
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        categoryRoles: [
          "enhancement"
        ],
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "enhancement"
        ],
        requestedState: "wontfix",
        request: {
          matches: "rejected"
        }
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "enhancement"
        ],
        requestedState: "wontfix"
      },
      outputs: {
        event: "reasonMissing",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "enhancement"
        ],
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "briefOpen",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        categoryRoles: [
          "enhancement"
        ]
      },
      outputs: {
        event: "nothingOpen",
        category: "enhancement",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        requestedState: "wontfix",
        wontfixReason: "implemented",
        implementedAt: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "categoryUnsettled",
        category: "",
        wontfixReason: "implemented",
        implementedAt: "{{inputs.implementedAt}}"
      }
    },
    {
      when: {
        requestedState: "wontfix",
        wontfixReason: "rejected"
      },
      outputs: {
        event: "categoryUnsettled",
        category: "",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        requestedState: "wontfix",
        request: {
          matches: "rejected"
        }
      },
      outputs: {
        event: "categoryUnsettled",
        category: "",
        wontfixReason: "rejected",
        implementedAt: ""
      }
    },
    {
      when: {
        requestedState: "wontfix"
      },
      outputs: {
        event: "categoryUnsettled",
        category: "",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "categoryUnsettled",
        category: "",
        wontfixReason: "",
        implementedAt: ""
      }
    },
    {
      when: {},
      outputs: {
        event: "categoryUnsettled",
        category: "",
        wontfixReason: "",
        implementedAt: ""
      }
    }
  ],
  AnnounceMove: [
    {
      when: {
        moveIsUnusual: true,
        requestedState: "ready-for-agent",
        briefWanted: true
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post an agent brief. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true,
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post no comment. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true,
        requestedState: "ready-for-human"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post a brief saying why a human has to take it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true,
        requestedState: "needs-info"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post triage notes for the reporter. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true,
        requestedState: "wontfix",
        wontfixReason: "implemented"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post a comment pointing to {{inputs.implementedAt}}, then close it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true,
        requestedState: "wontfix",
        category: "bug"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post a polite explanation, then close it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true,
        requestedState: "wontfix"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; write a rejection record in .out-of-scope/, post a comment linking to it, then close it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: true
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "This is an unusual move, from {{inputs.currentState}} to {{inputs.requestedState}}. On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post no comment. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "ready-for-agent",
        briefWanted: true
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post an agent brief. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "ready-for-agent"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post no comment. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "ready-for-human"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post a brief saying why a human has to take it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "needs-info"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post triage notes for the reporter. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "wontfix",
        wontfixReason: "implemented"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post a comment pointing to {{inputs.implementedAt}}, then close it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "wontfix",
        category: "bug"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post a polite explanation, then close it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false,
        requestedState: "wontfix"
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; write a rejection record in .out-of-scope/, post a comment linking to it, then close it. Shall I go ahead?"
      }
    },
    {
      when: {
        moveIsUnusual: false
      },
      outputs: {
        event: "moveAnnounced",
        plannedActions: "On {{inputs.itemRef}} I will apply {{inputs.requestedState}} and {{inputs.category}} and remove every other state and category role; post no comment. Shall I go ahead?"
      }
    }
  ],
  ClassifyOutcome: [
    {
      when: {
        settledState: "ready-for-agent",
        briefWanted: false
      },
      outputs: {
        event: "noCommentNeeded",
        outcomeKind: "ready-for-agent-without-brief",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #31 "
        },
        settledState: "ready-for-agent"
      },
      outputs: {
        event: "briefNeeded",
        outcomeKind: "ready-for-agent-with-brief",
        progressToPost: "",
        earlierRecords: [
          ".out-of-scope/plugin-system.md"
        ]
      }
    },
    {
      when: {
        "file:item.md": {
          contains: "# #31 "
        },
        settledState: "ready-for-human"
      },
      outputs: {
        event: "briefNeeded",
        outcomeKind: "ready-for-human",
        progressToPost: "",
        earlierRecords: [
          ".out-of-scope/plugin-system.md"
        ]
      }
    },
    {
      when: {
        settledState: "ready-for-agent"
      },
      outputs: {
        event: "briefNeeded",
        outcomeKind: "ready-for-agent-with-brief",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "ready-for-human"
      },
      outputs: {
        event: "briefNeeded",
        outcomeKind: "ready-for-human",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "needs-info"
      },
      outputs: {
        event: "notesNeeded",
        outcomeKind: "needs-info",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "wontfix",
        wontfixReason: "implemented"
      },
      outputs: {
        event: "closingCommentNeeded",
        outcomeKind: "wontfix-implemented",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "wontfix",
        category: "bug"
      },
      outputs: {
        event: "closingCommentNeeded",
        outcomeKind: "wontfix-rejected-bug",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "wontfix"
      },
      outputs: {
        event: "recordNeeded",
        outcomeKind: "wontfix-rejected-enhancement",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "needs-triage",
        plannedActions: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "noCommentNeeded",
        outcomeKind: "needs-triage",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "needs-triage",
        verificationReport: {
          matches: "\\S"
        }
      },
      outputs: {
        event: "progressNeeded",
        outcomeKind: "needs-triage",
        progressToPost: "Verified in this session: {{inputs.verificationReport}}",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "needs-triage",
        updatedPicture: {
          absent: true
        },
        grillingDecisions: []
      },
      outputs: {
        event: "noCommentNeeded",
        outcomeKind: "needs-triage",
        progressToPost: "",
        earlierRecords: []
      }
    },
    {
      when: {
        settledState: "needs-triage"
      },
      outputs: {
        event: "progressNeeded",
        outcomeKind: "needs-triage",
        progressToPost: "Settled in this session: {{inputs.grillingDecisions}}",
        earlierRecords: []
      }
    }
  ],
  WriteBrief: [
    {
      when: {
        agentBriefPath: {
          matches: "missing"
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "AGENT-BRIEF.md could not be read at {{inputs.agentBriefPath}}, so no brief was written. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        outcomeKind: "ready-for-human",
        itemType: "pr"
      },
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Brief\n\n{{inputs.itemRef}} ({{inputs.category}})\n\n**Why a human has to take it:** the PR is ready to merge; the merge is a human's call.\n\n**Verified:** {{inputs.verificationReport}}\n\n**Decisions:** {{inputs.grillingDecisions}}\n"
      },
      outputs: {
        event: "briefWritten"
      }
    },
    {
      when: {
        outcomeKind: "ready-for-human"
      },
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Brief\n\n{{inputs.itemRef}} ({{inputs.category}})\n\n**Why a human has to take it:** it needs a design decision an agent cannot take.\n\n**Verified:** {{inputs.verificationReport}}\n\n**Decisions:** {{inputs.grillingDecisions}}\n"
      },
      outputs: {
        event: "briefWritten"
      }
    },
    {
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Agent Brief\n\n{{inputs.itemRef}} ({{inputs.category}})\n\n**Verified:** {{inputs.verificationReport}} {{inputs.codePath}}\n\n**Decisions:** {{inputs.grillingDecisions}}\n"
      },
      outputs: {
        event: "briefWritten"
      }
    }
  ],
  WriteTriageNotes: [
    {
      when: {
        "file:item.md": {
          contains: "# #9 "
        }
      },
      attempt: 1,
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Triage Notes\n\nPlease tell us more about when it is slow.\n"
      },
      outputs: {
        event: "notesWritten"
      }
    },
    {
      when: {
        missingDetail: {
          matches: "\\S"
        }
      },
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- {{inputs.verificationReport}}\n\n**What we still need from you (@robin):**\n\n- Please tell us: {{inputs.missingDetail}}\n"
      },
      outputs: {
        event: "notesWritten"
      }
    },
    {
      when: {
        updatedPicture: {
          absent: true
        }
      },
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- The request as you described it. {{inputs.grillingDecisions}}\n\n**What we still need from you (@robin):**\n\n- Which result do you expect to see, step by step?\n"
      },
      outputs: {
        event: "notesWritten"
      }
    },
    {
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\n## Triage Notes\n\n**What we've established so far:**\n\n- {{inputs.updatedPicture.established}}\n\n**What we still need from you (@robin):**\n\n- {{inputs.updatedPicture.open}}\n"
      },
      outputs: {
        event: "notesWritten"
      }
    }
  ],
  WriteProgressNote: [
    {
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\nEstablished so far: {{inputs.progressToPost}}\n\nStill open: {{inputs.openQuestions}}\n"
      },
      outputs: {
        event: "progressWritten"
      }
    }
  ],
  WriteRejectionRecord: [
    {
      when: {
        outOfScopePath: {
          matches: "missing"
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "OUT-OF-SCOPE.md could not be read at {{inputs.outOfScopePath}}, so no record was written. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        itemRef: "#31"
      },
      outputs: {
        event: "recordWritten",
        rejectionRecord: ".out-of-scope/third-party-plugins.md"
      }
    },
    {
      when: {
        itemRef: "#42"
      },
      outputs: {
        event: "recordWritten",
        rejectionRecord: ".out-of-scope/csv-export.md"
      }
    },
    {
      outputs: {
        event: "recordWritten",
        rejectionRecord: ".out-of-scope/declined-request.md"
      }
    }
  ],
  WriteWontfixComment: [
    {
      when: {
        outcomeKind: "wontfix-implemented"
      },
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\nThank you. This already exists: see {{inputs.implementedAt}}. {{inputs.directionNote}}\n"
      },
      outputs: {
        event: "closingCommentWritten"
      }
    },
    {
      when: {
        outcomeKind: "wontfix-rejected-enhancement"
      },
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\nThank you for the idea. We will not take it up. {{inputs.directionNote}} The reasons are recorded in {{inputs.rejectionRecord}}.\n"
      },
      outputs: {
        event: "closingCommentWritten"
      }
    },
    {
      files: {
        "comment.md": "> *This was generated by AI during triage.*\n\nThank you for the report. We will not act on it. {{inputs.directionNote}}\n"
      },
      outputs: {
        event: "closingCommentWritten"
      }
    }
  ],
  PostComment: [
    {
      when: {
        itemRef: "#98"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The comment could not be posted on {{inputs.itemRef}}. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      outputs: {
        event: "commentPosted",
        postedComment: "https://tracker.example.org/items/{{inputs.itemRef}}/comments/1"
      }
    }
  ],
  ApplyRoles: [
    {
      when: {
        itemRef: "#90"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "The labels of {{inputs.itemRef}} could not be changed. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      when: {
        outcomeKind: {
          matches: "^wontfix"
        }
      },
      outputs: {
        event: "closeNeeded",
        finalState: "{{inputs.settledState}}",
        finalCategory: "{{inputs.category}}"
      }
    },
    {
      when: {
        earlierRecords: []
      },
      outputs: {
        event: "rolesApplied",
        finalState: "{{inputs.settledState}}",
        finalCategory: "{{inputs.category}}"
      }
    },
    {
      outputs: {
        event: "earlierRecordToRevise",
        finalState: "{{inputs.settledState}}",
        finalCategory: "{{inputs.category}}"
      }
    }
  ],
  CloseItem: [
    {
      when: {
        itemRef: "#89"
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "{{inputs.itemRef}} could not be closed. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      outputs: {
        event: "itemClosed",
        itemClosed: true
      }
    }
  ],
  ReviseEarlierRecord: [
    {
      when: {
        outOfScopePath: {
          matches: "missing"
        }
      },
      outputs: {
        event: "actionFailed",
        maintainerMessage: "OUT-OF-SCOPE.md could not be read at {{inputs.outOfScopePath}}, so no earlier record was changed. Already done:\n{{inputs.doneSoFar}}"
      }
    },
    {
      outputs: {
        event: "recordRevised",
        revisedRecords: [
          ".out-of-scope/plugin-system.md: removed"
        ]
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
    if (!row) {
      const shown = Object.entries(inputs).map(([k, v]) => `${k}=${JSON.stringify(v)?.slice(0, 40)}`).join(", ").slice(0, 240);
      throw new Error(`standins.json has no row for ${state} (visit ${visit}, reason "${reason.slice(0, 80)}"; inputs ${shown || "none"})`);
    }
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
var CheckSetup = play("CheckSetup");
var InterpretRequest = play("InterpretRequest");
var ResolveItem = play("ResolveItem");
var QueryItems = play("QueryItems");
var ReadItem = play("ReadItem");
var EnterTriage = play("EnterTriage");
var PresentUpdatedPicture = play("PresentUpdatedPicture");
var CheckCodebase = play("CheckCodebase");
var Recommend = play("Recommend");
var ChooseCheck = play("ChooseCheck");
var ReproduceBug = play("ReproduceBug");
var CheckPullRequest = play("CheckPullRequest");
var ProposeGrilling = play("ProposeGrilling");
var StartGrilling = play("StartGrilling");
var AskRound = play("AskRound");
var RecordDecisions = play("RecordDecisions");
var CheckPicture = play("CheckPicture");
var ReadItemToMove = play("ReadItemToMove");
var CheckMove = play("CheckMove");
var AnnounceMove = play("AnnounceMove");
var ClassifyOutcome = play("ClassifyOutcome");
var WriteBrief = play("WriteBrief");
var WriteTriageNotes = play("WriteTriageNotes");
var WriteProgressNote = play("WriteProgressNote");
var WriteRejectionRecord = play("WriteRejectionRecord");
var WriteWontfixComment = play("WriteWontfixComment");
var PostComment = play("PostComment");
var ApplyRoles = play("ApplyRoles");
var CloseItem = play("CloseItem");
var ReviseEarlierRecord = play("ReviseEarlierRecord");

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
