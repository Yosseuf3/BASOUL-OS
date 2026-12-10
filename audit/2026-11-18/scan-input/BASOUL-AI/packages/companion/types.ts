export type Priority="critical"|"high"|"medium"|"low"; export type TaskStatus="todo"|"doing"|"blocked"|"done";
export type CompanionTask={id:string;title:string;priority:Priority;dueAt?:number;status:TaskStatus;dependencies:string[];projectId?:string;risk?:string;source:string};
export type CalendarEvent={id:string;title:string;startsAt:number;endsAt:number;location?:string;source:string;readOnly:true;preparation:string[]};
export type CompanionProject={id:string;name:string;milestone:string;progress:number;risks:string[];recentActivity:string[];repositories:string[];releases:string[];architectureStatus:string};
export type KnowledgeItem={id:string;title:string;kind:"engineering-memory"|"personal-note"|"architecture"|"project-document"|"executive-summary";source:string;citation:string;version?:string;memoryProposal?:{text:string;approved:false}};
export type FileReference={id:string;name:string;kind:"upload"|"recent"|"reference"|"architecture-pdf"|"engineering-book"|"project-document";version?:string;source:string;deletion:"manual-only"};
export type Goal={id:string;title:string;horizon:"long-term"|"quarter"|"week"|"today";progress:number;milestones:string[];suggestions:string[]};
export type CompanionSnapshot={generatedAt:number;events:CalendarEvent[];tasks:CompanionTask[];projects:CompanionProject[];knowledge:KnowledgeItem[];files:FileReference[];goals:Goal[];pendingApprovals:number;repositoryHealth:string;recentReleases:string[];notifications:string[];externalWrites:false};
