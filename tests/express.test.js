import { createServer } from 'node:http';
import { createApp } from '../src/app.js';
import { runSuite } from './suite.js';
runSuite(store => createServer(createApp(store)));
