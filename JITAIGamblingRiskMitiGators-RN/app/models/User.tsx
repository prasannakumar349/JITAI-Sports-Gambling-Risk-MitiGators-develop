export default class User {
    public userId: string;
    public email: string;
    public firstName: string;
    public lastName: string;
    public birthDate: string;
    public gender: string;
    public heightFeet: string;
    public heightInches: string;
    public currentWeight: number;
    public lastRating: number;

    constructor(userId: string, email: string, fName: string, lName: string, bDate: string, gender: string, hFeet: string, hInches: string, cWeight: number, lastRating: number) {
        this.userId = userId;
        this.email = email;
        this.firstName = fName;
        this.lastName = lName;
        this.birthDate = bDate;
        this.gender = gender;
        this.heightFeet = hFeet;
        this.heightInches = hInches;
        this.currentWeight = cWeight;
        this.lastRating = lastRating;
    }

    public cloneUser() {
        return new User(this.userId, this.email, this.firstName, this.lastName, this.birthDate, this.gender, this.heightFeet, this.heightInches, this.currentWeight, this.lastRating);
    }
}