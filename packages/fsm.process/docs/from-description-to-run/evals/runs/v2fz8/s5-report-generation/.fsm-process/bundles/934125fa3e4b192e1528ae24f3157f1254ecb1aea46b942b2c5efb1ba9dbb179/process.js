var __defProp = Object.defineProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// process:scripted/index.ts
var scripted_exports = {};
__export(scripted_exports, {
  ProposeOutline: () => ProposeOutline,
  ReviseOutline: () => ReviseOutline,
  WriteConclusion: () => WriteConclusion,
  WriteIntroduction: () => WriteIntroduction
});

// process:scripted/standins.json
var standins_default = {
  ProposeOutline: [
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n8\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.7}}",
              heading: "On the question: {{inputs.brief.questions.7}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n7\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n6\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n5\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n4\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n3\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n2\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal incomplete until helped\\][\\s\\S]*\\n1\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n8\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.7}}",
              heading: "On the question: {{inputs.brief.questions.7}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n7\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n6\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n5\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n4\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n3\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n2\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped\\][\\s\\S]*\\n1\\. "
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n8\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.7}}",
              heading: "On the question: {{inputs.brief.questions.7}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n7\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n6\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n5\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n4\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n3\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n2\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          matches: "\\[proposal crashes until helped twice\\][\\s\\S]*\\n1\\. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[proposal incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "Only one point",
              bulletPoints: [
                "The short answer"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[proposal incomplete until helped]"
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "Only one point",
              bulletPoints: [
                "The short answer"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[proposal crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The proposal could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "[proposal crashes until helped]"
        }
      },
      fail: "The proposal could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "[proposal crashes until helped twice]"
        }
      },
      fail: "The proposal could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n8. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.7}}",
              heading: "On the question: {{inputs.brief.questions.7}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n7. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.6}}",
              heading: "On the question: {{inputs.brief.questions.6}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n6. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.5}}",
              heading: "On the question: {{inputs.brief.questions.5}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n5. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.4}}",
              heading: "On the question: {{inputs.brief.questions.4}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n4. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.3}}",
              heading: "On the question: {{inputs.brief.questions.3}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n3. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            },
            {
              question: "{{inputs.brief.questions.2}}",
              heading: "On the question: {{inputs.brief.questions.2}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n2. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            },
            {
              question: "{{inputs.brief.questions.1}}",
              heading: "On the question: {{inputs.brief.questions.1}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}",
                "An example"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "\n1. "
        }
      },
      outputs: {
        event: "outlineProposed",
        proposedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "On the question: {{inputs.brief.questions.0}}",
              bulletPoints: [
                "The short answer",
                "What it means for {{inputs.brief.audience}}"
              ]
            }
          ]
        }
      }
    }
  ],
  ReviseOutline: [
    {
      when: {
        comments: {
          contains: "[revision incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineRevised",
        revisedOutline: {
          title: "{{inputs.outline.title}} (revised: {{inputs.comments}})",
          sections: "{{inputs.outline.sections}}"
        }
      }
    },
    {
      when: {
        comments: {
          contains: "[revision crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "outlineRevised",
        revisedOutline: {
          title: "{{inputs.outline.title}} (revised: {{inputs.comments}})",
          sections: "{{inputs.outline.sections}}"
        }
      }
    },
    {
      attempt: 9,
      when: {
        comments: {
          contains: "[revision crashes until helped twice]"
        }
      },
      outputs: {
        event: "outlineRevised",
        revisedOutline: {
          title: "{{inputs.outline.title}} (revised: {{inputs.comments}})",
          sections: "{{inputs.outline.sections}}"
        }
      }
    },
    {
      when: {
        comments: {
          contains: "[revision incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "outlineRevised",
        revisedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "Only one point",
              bulletPoints: [
                "The short answer"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        comments: {
          contains: "[revision incomplete until helped]"
        }
      },
      outputs: {
        event: "outlineRevised",
        revisedOutline: {
          title: "{{inputs.brief.subject}}: a technical report",
          sections: [
            {
              question: "{{inputs.brief.questions.0}}",
              heading: "Only one point",
              bulletPoints: [
                "The short answer"
              ]
            }
          ]
        }
      }
    },
    {
      when: {
        comments: {
          contains: "[revision crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The revision could not be done: the service it needs did not answer."
    },
    {
      when: {
        comments: {
          contains: "[revision crashes until helped]"
        }
      },
      fail: "The revision could not be done: the service it needs did not answer."
    },
    {
      when: {
        comments: {
          contains: "[revision crashes until helped twice]"
        }
      },
      fail: "The revision could not be done: the service it needs did not answer."
    },
    {
      outputs: {
        event: "outlineRevised",
        revisedOutline: {
          title: "{{inputs.outline.title}} (revised: {{inputs.comments}})",
          sections: "{{inputs.outline.sections}}"
        }
      }
    }
  ],
  WriteIntroduction: [
    {
      when: {
        "file:brief.md": {
          contains: "[introduction incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "introductionWritten",
        introduction: "This report on {{inputs.brief.subject}} is for {{inputs.brief.audience}}. It answers {{inputs.brief.questions}}."
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[introduction crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "introductionWritten",
        introduction: "This report on {{inputs.brief.subject}} is for {{inputs.brief.audience}}. It answers {{inputs.brief.questions}}."
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          contains: "[introduction crashes until helped twice]"
        }
      },
      outputs: {
        event: "introductionWritten",
        introduction: "This report on {{inputs.brief.subject}} is for {{inputs.brief.audience}}. It answers {{inputs.brief.questions}}."
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[introduction incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "introductionWritten",
        introduction: ""
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[introduction incomplete until helped]"
        }
      },
      outputs: {
        event: "introductionWritten",
        introduction: ""
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[introduction crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The introduction could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "[introduction crashes until helped]"
        }
      },
      fail: "The introduction could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "[introduction crashes until helped twice]"
        }
      },
      fail: "The introduction could not be done: the service it needs did not answer."
    },
    {
      outputs: {
        event: "introductionWritten",
        introduction: "This report on {{inputs.brief.subject}} is for {{inputs.brief.audience}}. It answers {{inputs.brief.questions}}."
      }
    }
  ],
  WriteConclusion: [
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion incomplete until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "conclusionWritten",
        conclusion: "The sections above answer every question on {{inputs.brief.subject}} for {{inputs.brief.audience}}."
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion crashes until helped]"
        },
        reason: {
          contains: "the cause is removed"
        }
      },
      outputs: {
        event: "conclusionWritten",
        conclusion: "The sections above answer every question on {{inputs.brief.subject}} for {{inputs.brief.audience}}."
      }
    },
    {
      attempt: 9,
      when: {
        "file:brief.md": {
          contains: "[conclusion crashes until helped twice]"
        }
      },
      outputs: {
        event: "conclusionWritten",
        conclusion: "The sections above answer every question on {{inputs.brief.subject}} for {{inputs.brief.audience}}."
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion incomplete once]"
        },
        retriesUsed: 0
      },
      outputs: {
        event: "conclusionWritten",
        conclusion: "  "
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion incomplete until helped]"
        }
      },
      outputs: {
        event: "conclusionWritten",
        conclusion: "  "
      }
    },
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion crashes once]"
        },
        retriesUsed: 0
      },
      fail: "The conclusion could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion crashes until helped]"
        }
      },
      fail: "The conclusion could not be done: the service it needs did not answer."
    },
    {
      when: {
        "file:brief.md": {
          contains: "[conclusion crashes until helped twice]"
        }
      },
      fail: "The conclusion could not be done: the service it needs did not answer."
    },
    {
      outputs: {
        event: "conclusionWritten",
        conclusion: "The sections above answer every question on {{inputs.brief.subject}} for {{inputs.brief.audience}}."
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
var ProposeOutline = play("ProposeOutline");
var ReviseOutline = play("ReviseOutline");
var WriteIntroduction = play("WriteIntroduction");
var WriteConclusion = play("WriteConclusion");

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
