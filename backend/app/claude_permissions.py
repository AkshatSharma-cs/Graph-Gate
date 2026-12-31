"""Narrow syntax diagnostics for shared Claude Code permission declarations."""
import re
from collections import Counter

CATEGORIES = ("allow", "ask", "deny")
TOOL_ONLY = re.compile(r"[A-Za-z][A-Za-z0-9_]*")
WRAPPER = re.compile(r"([A-Za-z][A-Za-z0-9_]*)\((.*)\)", re.DOTALL)
SIMPLE_TOOLS = {"Read", "Edit", "Write", "NotebookEdit", "WebFetch", "WebSearch",
                "Bash", "PowerShell", "Agent", "Skill", "Glob", "Grep"}
FILE_TOOLS = {"Read", "Edit", "Write", "NotebookEdit"}


def rule_syntax(text):
    """Classify a supported outer form without interpreting vendor match behavior."""
    if TOOL_ONLY.fullmatch(text) and text in SIMPLE_TOOLS:
        return "supported", f"Tool-wide declaration for {text}."
    match = WRAPPER.fullmatch(text)
    if match:
        tool, specifier = match.groups()
        if tool in SIMPLE_TOOLS and not specifier.strip():
            return "malformed", "Supply a specifier inside the parentheses or use the bare tool name."
        if tool in SIMPLE_TOOLS and specifier == "*":
            return "supported", f"Wildcard declaration for {tool}."
        if tool in FILE_TOOLS and not any(character in specifier for character in "()\r\n"):
            return "supported", f"Path declaration for {tool}."
        if tool == "WebFetch" and re.fullmatch(r"domain:[A-Za-z0-9.-]+", specifier):
            return "supported", "Domain declaration for WebFetch."
    elif not text.endswith(")") and text.split("(", 1)[0] in SIMPLE_TOOLS and "(" in text:
        return "malformed", "Close the permission rule with a parenthesis."
    return "unsupported", "Preserved as written. GraphGate cannot verify this rule syntax."


def describe_permissions(permissions):
    lists = {}
    duplicates = unsupported = 0
    for category in CATEGORIES:
        seen = Counter()
        entries = []
        for rule in permissions.get(category, []):
            status, message = rule_syntax(rule)
            duplicate = seen[rule] > 0
            seen[rule] += 1
            duplicates += duplicate
            unsupported += status == "unsupported"
            entries.append({"status": status, "message": message, "duplicate": duplicate})
        lists[category] = entries
    return {"rules": lists, "duplicates": duplicates, "unsupported": unsupported}
