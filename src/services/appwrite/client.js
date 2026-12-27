import { Client, Account, TablesDB, Storage, Functions, Teams } from 'appwrite';
import { APPWRITE_CONFIG, isAppwriteConfigured } from './config';

const client = new Client();

if (isAppwriteConfigured()) {
  client.setEndpoint(APPWRITE_CONFIG.endpoint).setProject(APPWRITE_CONFIG.projectId);
}

export const appwriteClient = client;
export const account = new Account(client);
export const tablesDB = new TablesDB(client);
export const storage = new Storage(client);
export const functions = new Functions(client);
export const teams = new Teams(client);
