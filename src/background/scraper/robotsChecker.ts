import { getOrigin } from './urlUtils';
import { fetchWithTimeout } from './fetchUtils';

interface RobotsRule {
  type: 'allow' | 'disallow';
  path: string;
}

interface RobotsGroup {
  agents: string[];
  rules: RobotsRule[];
}

/**
 * Minimal robots.txt evaluator. Supports the common subset: User-agent groups,
 * Allow/Disallow prefix rules (longest-match-wins, allow breaks ties). Does not
 * implement wildcard (`*`, `$`) path patterns. Fails open (allows crawling) if
 * robots.txt is missing or unparsable, per common crawler convention.
 */
export class RobotsChecker {
  private cache = new Map<string, RobotsGroup[] | null>();

  async isAllowed(targetUrl: string): Promise<boolean> {
    const origin = getOrigin(targetUrl);

    if (!this.cache.has(origin)) {
      this.cache.set(origin, await this.fetchAndParse(origin));
    }

    const groups = this.cache.get(origin);
    if (!groups || groups.length === 0) return true;

    const applicableGroup = groups.find((g) => g.agents.includes('*'));
    if (!applicableGroup) return true;

    const pathname = new URL(targetUrl).pathname || '/';
    let bestMatch: RobotsRule | null = null;

    for (const rule of applicableGroup.rules) {
      if (!rule.path) continue;
      if (pathname.startsWith(rule.path)) {
        if (!bestMatch || rule.path.length > bestMatch.path.length) {
          bestMatch = rule;
        } else if (rule.path.length === bestMatch.path.length && rule.type === 'allow') {
          bestMatch = rule;
        }
      }
    }

    return bestMatch ? bestMatch.type === 'allow' : true;
  }

  private async fetchAndParse(origin: string): Promise<RobotsGroup[] | null> {
    try {
      const response = await fetchWithTimeout(`${origin}/robots.txt`, 5000);
      if (response.status >= 400) return null;
      const text = await response.text();
      return this.parse(text);
    } catch (err) {
      console.warn(`robots.txt unavailable for ${origin}, allowing all`, err instanceof Error ? err.message : err);
      return null;
    }
  }

  private parse(text: string): RobotsGroup[] {
    const groups: RobotsGroup[] = [];
    let currentAgents: string[] = [];
    let currentRules: RobotsRule[] = [];
    let sawRuleSinceAgent = false;

    const flush = () => {
      if (currentAgents.length > 0) groups.push({ agents: currentAgents, rules: currentRules });
    };

    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.split('#')[0].trim();
      if (!line) continue;
      const separatorIndex = line.indexOf(':');
      if (separatorIndex === -1) continue;
      const field = line.slice(0, separatorIndex).trim().toLowerCase();
      const value = line.slice(separatorIndex + 1).trim();

      if (field === 'user-agent') {
        if (sawRuleSinceAgent) {
          flush();
          currentAgents = [value.toLowerCase()];
          currentRules = [];
          sawRuleSinceAgent = false;
        } else {
          currentAgents.push(value.toLowerCase());
        }
      } else if (field === 'allow' || field === 'disallow') {
        currentRules.push({ type: field, path: value });
        sawRuleSinceAgent = true;
      }
    }
    flush();
    return groups;
  }
}
