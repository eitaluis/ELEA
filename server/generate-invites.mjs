import {randomBytes} from "node:crypto";
console.log(JSON.stringify(Array.from({length:3},()=>randomBytes(32).toString("base64url"))));
