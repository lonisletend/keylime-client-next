export const taskList = [
    {
        "id": 21,
        "title": "【M3】WMS5效期调整项目",
        "description": "M3】WMS5效期调整项目",
        "type": 0,
        "catId": 1,
        "categoryName": "WorkFlow",
        "priority": 0,
        "startTime": 1709222400,
        "endTime": 1711900799,
        "currDay": 31,
        "countDownDay": 1,
        "expDay": 31,
        "currDayRatio": 100.00,
        "expNum": 10,
        "complNum": 8,
        "complNumRatio": 80.00,
        "status": 5,
        "statusName": "进行中",
        "userId": 1,
        "ct": 1709519514582,
        "ut": 1710295720541,
        "dt": 0,
        "isDeleted": 0
    }]

export type Task = (typeof taskList)[number]
