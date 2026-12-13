#!/usr/bin/env node

import { run } from "./CliArguments.js";

process.exitCode = await run(process.argv);
