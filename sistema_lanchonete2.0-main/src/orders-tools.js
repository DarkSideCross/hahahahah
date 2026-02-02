const { compareAsc, format } = require('date-fns');
const { getOrdersBD } = require('./acess-bd').module;

format(new Date(2014, 5, 2), "yyyy-MM-dd");

const URL_FINISH_CHECK = 'https://orders-home-api.anota.ai/auth/order/home-production?page=1&check=2&limit=500';
const URL_PRODUCTION_CHECK = 'https://orders-home-api.anota.ai/auth/order/home-production?page=1&check=1&limit=500';

const REQUEST = {
  "headers": {
    "accept": "application/json, text/plain, */*",
    "authorization": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJfaWQiOiI2NTRhOWMyMmM4OGQxODAwMTIwYTg3MWEiLCJpZHBhZ2UiOiI2NTRhOWMyMmIzYzkwNTAwMTI0OTRlMDkiLCJ0b2tlbmlkIjoiNjg3YWM1MDFhYzhlOTc3MDA2OTUyZTM4IiwiaWF0IjoxNzY5MjkzMjE3LCJhdWQiOiJhdXRoIiwiaXNzIjoic2Vzc2lvbi1hcGkifQ.Hj-t1AlAFb5hYApTDf0m9fEL_8bFIkzM7MITXhKE5S8",
    "priority": "u=1, i",
    "x-anota-page-id": "654a9c22b3c9050012494e09",
    "x-anota-session-id": "15a0864b-fecb-48ae-bd36-d39bbe8bab0e",
    "x-anota-url": "/main/orders",
    "x-anota-user-id": "654a9c22c88d1800120a871a",
  }
}

async function sortOrders (orders) {
    return orders.sort((a, b) => compareAsc(new Date(a.date), new Date(b.date)));
}

exports.module = {
    async getServerOrders () {
        const responseProduction = await fetch(URLS.checkProduction, bodyRequestAnotaaiAPI);
        const ordersProductionDirty = (await responseProduction.json()).docs;
        const responseFinish = await fetch(URLS.checkFinish, bodyRequestAnotaaiAPI);
        const ordersFinish = (await responseFinish.json()).docs;
    
        const ordersProduction = ordersProductionDirty.filter(orderProduction => {
            let isDuplicated = false;
            ordersFinish.forEach(orderFinish => {
                if (orderProduction.numorder === orderFinish.numorder) {
                    isDuplicated = true;
                }
            })
            return !isDuplicated;
        })
    
        const orders = ordersProduction.concat(ordersFinish);
    
        const ordersFormated = orders.map((order, i) => {
            const { createdAt, numorder, total, deliverymode, payed, deliveryprice, ifood_id } = order;
    
            const couponPrice = order.coupon ? order.coupon.totalOff : 0;
            const is_ifood = ifood_id ? true : false;
    
            let fee = 0;
            let totalPrice = total;
            if (is_ifood) {
                fee = deliveryprice < 9 ? deliveryprice + 2 : deliveryprice + 1;
                
                if (couponPrice > 5) {
                    totalPrice += couponPrice - 5;
                }
            } else {
                fee = deliveryprice;
            }
            
            return {
                id: numorder,
                total: totalPrice,
                type: deliverymode === 'delivery' ? 'ENTREGA' : 'RETIRADA',
                status: payed ? 'PAGO' : 'NÃO',
                fee: fee,
                date: createdAt,
                is_ifood,
                motoboy: 'N/A'
            }
        })
        
        return await sortOrders(ordersFormated);
    },

    filterNewOrders (oldOrders, currentOrders) {
        const newOrders = [];
        currentOrders.forEach(currentOrder => {
            let existOrder = false;
            for (let i = 0; i < oldOrders.length; i++) {
                const oldOrder = oldOrders[i];
                if (currentOrder.id === oldOrder.id) {
                    existOrder = true;
                    break;
                }
            }
            if (!existOrder) {
                newOrders.push(currentOrder);
            }
        })
        return newOrders;
    },

    async calculateResult() {
        const ordersDelivery = await getOrdersBD('ENTREGA');
        const totalDelivery = ordersDelivery.reduce((acc, order) => acc + order.total, 0);    
        const ordersWithdraw = await getOrdersBD('RETIRADA');
        const totalWithdraw = ordersWithdraw.reduce((acc, order) => acc + order.total, 0);

        return {
            totalDelivery: totalDelivery.toFixed(2),
            totalWithdraw: totalWithdraw.toFixed(2),
            total: (totalWithdraw + totalDelivery).toFixed(2)
        };
    }
}