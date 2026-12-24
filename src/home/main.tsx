import '../shared/ui/base.css';
import './home.css';
import { gamePath } from '../shared/catalog';
import { readCode } from '../shared/online/protocol';
import { startApp } from '../shared/ui/startApp';
import { Home } from './Home';

// Links from before there were several games lead here: `/?room=CODE`. Any
// game's page sends a visitor on when the code belongs to another game.
const room = readCode(new URLSearchParams(window.location.search).get('room'));
if (room) window.location.replace(gamePath('smallworld', room));
else startApp(<Home />);
