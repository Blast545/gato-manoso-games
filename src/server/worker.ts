// This site's server on Cloudflare: the shared one, with this site's games.
// wrangler.jsonc finds the rooms by the name `GameRoom`.

import { GameRoomBase, serveSite } from 'gato-manoso-template/server/worker';
import type { RuleBook } from 'gato-manoso-template/server/worker';
import { SITE_TITLE } from '../catalog';
import { RULES } from './rules';

export default serveSite({ title: SITE_TITLE, rules: RULES });

export class GameRoom extends GameRoomBase {
  protected override get rules(): RuleBook {
    return RULES;
  }
}
