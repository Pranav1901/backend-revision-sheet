// Register topics here. To add a new topic (e.g. Spring Boot in phase 2):
//   1. Create src/content/springboot.js following the same format as java.js
//   2. Import it below and add it to the `topics` array
import java from "./java.js";
import collections from "./collections.js";
import concurrency from "./concurrency.js";
import jvm from "./jvm.js";
import spring from "./spring.js";
import microservices from "./microservices.js";
import kafka from "./kafka.js";
import sql from "./sql.js";
import dbms from "./dbms.js";
import lld from "./lld.js";
import hld from "./hld.js";
import os from "./os.js";
import networking from "./networking.js";
import devops from "./devops.js";
import aws from "./aws.js";

// Private topic: projects.js holds personal project stories. It's gitignored (and in
// .vercelignore), so it exists only on this machine. import.meta.glob returns an empty
// object when the file is missing, so the deployed build simply has no "My project stories" tab.
const privateTopics = Object.values(import.meta.glob("./projects.js", { eager: true })).map((m) => m.default);

export const topics = [java, collections, concurrency, jvm, spring, microservices, kafka, sql, dbms, lld, hld, os, networking, devops, aws, ...privateTopics];

// Flat list of all cards, each tagged with its topic id
export const cards = topics.flatMap((t) => t.cards.map((c) => ({ ...c, topic: t.id })));
