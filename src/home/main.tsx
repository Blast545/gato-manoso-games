import 'gato-manoso-template/ui/base.css';
import { FIRST_GAME, gamePath } from 'gato-manoso-template/catalog';
import { Home } from 'gato-manoso-template/home/Home';
import { readCode } from 'gato-manoso-template/online/protocol';
import { startApp } from 'gato-manoso-template/ui/startApp';
import { GAMES, SITE_TITLE } from '../catalog';
import { COVERS } from './covers';

// Links from before there were several games lead here: `/?room=CODE`. Any
// game's page sends a visitor on when the code belongs to another game.
const room = readCode(new URLSearchParams(window.location.search).get('room'));
if (room) window.location.replace(gamePath(FIRST_GAME, room));
else startApp(<Home title={SITE_TITLE} games={GAMES} covers={COVERS} />);
