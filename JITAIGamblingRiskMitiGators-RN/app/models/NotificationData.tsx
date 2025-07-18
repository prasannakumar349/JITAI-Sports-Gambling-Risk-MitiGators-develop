export default class NotificationData {
    public id: number;
    public user: number
    public title: string;
    public message: string;
    public timestamp: Date;
    public readStatus: boolean;

    constructor(id: number, user: number, title: string, message: string, timestamp: Date, readStatus: boolean) {
        this.id = id;
        this.user = user;
        this.title = title;
        this.message = message;
        this.timestamp = timestamp;
        this.readStatus = readStatus;
    }
}