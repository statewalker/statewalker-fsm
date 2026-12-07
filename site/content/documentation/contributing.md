---
title: Contributing
description: "How to contribute to StateWalker FSM: setup, code, documentation and test guidelines, pull requests and issues."
---

We welcome contributions to StateWalker FSM! Whether you're fixing bugs, adding features, improving documentation, or sharing examples, your help makes the project better for everyone.

## Quick Start for Contributors

1. **Fork the repository** on GitHub
2. **Clone your fork** locally
3. **Install dependencies** with `pnpm install`
4. **Create a branch** for your changes
5. **Make your changes** following our guidelines
6. **Test your changes** thoroughly
7. **Submit a pull request** with a clear description

## Ways to Contribute

### Documentation
- Fix typos or improve clarity
- Add examples or use cases
- Translate documentation
- Create tutorials or guides

### Bug Reports
- Report issues with clear reproduction steps
- Provide minimal code examples
- Include environment details
- Suggest potential fixes

### Feature Requests
- Propose new functionality
- Discuss use cases and benefits
- Consider backward compatibility
- Provide implementation ideas

### Code Contributions
- Fix bugs or implement features
- Improve performance
- Add tests
- Enhance TypeScript types

## Development Setup

### Prerequisites
- Node.js 22 or later
- pnpm (through `corepack enable`)
- Git

### Local Development
```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/statewalker-fsm.git
cd statewalker-fsm

# Install dependencies
pnpm install

# Run tests
pnpm test

# Build the packages
pnpm build

# Serve this site with live reload
npx -y @statewalker/site-astro@0 dev site
```

## Code Guidelines

### TypeScript Standards
- Use strict TypeScript configuration
- Provide complete type definitions
- Avoid `any` type unless absolutely necessary
- Use descriptive type names

### Code Style
- Follow existing code formatting
- Use meaningful variable and function names
- Add JSDoc comments for public APIs
- Keep functions small and focused

### Testing Requirements
- Write tests for all new functionality
- Maintain or improve test coverage
- Include both unit and integration tests
- Test error conditions and edge cases

## Documentation Guidelines

### Writing Style
- Use clear, concise language
- Include practical examples
- Explain the "why" not just the "how"
- Consider different skill levels

### File Organization
- Follow existing folder structure
- Use descriptive file names
- Include appropriate metadata
- Link related sections

### Code Examples
- Provide complete, runnable examples
- Include expected output
- Show both success and error cases
- Use realistic scenarios

## Testing Guidelines

### Test Structure
```typescript
describe("Feature Name", () => {
  test("should handle normal case", () => {
    // Arrange
    const config = { /* test configuration */ };
    
    // Act
    const result = new FsmProcess(config);
    
    // Assert
    expect(result).toBeDefined();
  });
  
  test("should handle error case", () => {
    // Test error conditions
  });
});
```

### Test Categories
- **Unit Tests**: Test individual functions and classes
- **Integration Tests**: Test component interactions
- **Example Tests**: Verify documentation examples work
- **Performance Tests**: Ensure acceptable performance

## Pull Request Process

### Before Submitting
1. Ensure all tests pass
2. Update documentation if needed
3. Add changelog entry for significant changes
4. Rebase on latest main branch

### PR Description Template
```markdown
## Description
Brief description of changes

## Type of Change
- Bug fix
- New feature
- Documentation update
- Performance improvement

## Testing
- Tests added/updated
- All tests pass
- Manual testing completed

## Checklist
- Code follows style guidelines
- Self-review completed
- Documentation updated
- No breaking changes (or properly documented)
```

### Review Process
1. Automated checks run (tests, linting, etc.)
2. Maintainer review for code quality and design
3. Community feedback welcome
4. Address review feedback
5. Approval and merge

## Issue Guidelines

### Bug Reports
Use this template:
```markdown
**Describe the bug**
Clear description of the issue

**To Reproduce**
Steps to reproduce the behavior:
1. Create state machine with config...
2. Call method...
3. Observe error...

**Expected behavior**
What you expected to happen

**Environment:**
- StateWalker FSM version: [e.g. 1.0.0]
- Browser/Node.js version: [e.g. Chrome 91, Node 16]
- OS: [e.g. Windows 10, macOS 11]

**Additional context**
Any other relevant information
```

### Feature Requests
```markdown
**Is your feature request related to a problem?**
Description of the problem

**Describe the solution you'd like**
Clear description of desired functionality

**Describe alternatives you've considered**
Other approaches you've thought about

**Use cases**
Real-world scenarios where this would be useful

**Additional context**
Any other relevant information
```

## Recognition

Contributors are recognized in:
- CONTRIBUTORS.md file
- Release notes for significant contributions
- Documentation credits
- Community highlights

## Getting Help

### Development Questions
- Open a GitHub Discussion
- Join our Discord/Slack community
- Ask in issue comments

### Coordination
- Check existing issues and PRs before starting
- Discuss major changes in issues first
- Ask for assignment on issues you want to work on

## Code of Conduct

We are committed to providing a welcoming and inclusive environment:

- **Be respectful** - Value different viewpoints and experiences
- **Be constructive** - Focus on what's best for the community
- **Be collaborative** - Help others learn and grow
- **Be patient** - Remember everyone has different experience levels

## Areas Needing Help

Current priorities:
- Performance optimization examples
- Framework integration guides
- Advanced use case documentation
- Visual debugging tools
- Testing utilities
- Migration guides

Thank you for contributing to StateWalker FSM!

<!-- TODO: Add contributor onboarding checklist -->
<!-- TODO: Include development environment setup scripts -->
<!-- TODO: Add code review guidelines for maintainers -->
<!-- TODO: Create contributor recognition system -->
