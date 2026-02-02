const fs = require('node:fs');
const path = require('node:path');

exports.module = {
    async getOrdersBD(type) { 
        const ORDERS_BD = JSON.parse(fs.readFileSync(path.resolve(__dirname, './data/orders.json'), 'utf-8'));
        if (type === 'ENTREGA') {
            return ORDERS_BD.filter(order => order.type === type);
        } else if (type === 'RETIRADA') {
            return ORDERS_BD.filter(order => order.type === type);
        }
        return ORDERS_BD;
    },
    
    async setOrdersBD(GLOBAL_ORDERS) {
        fs.writeFileSync(path.resolve(__dirname, './data/orders.json'), JSON.stringify(GLOBAL_ORDERS), 'utf-8');
    },

    async setNewOrdersBD(orders) {
        const GLOBAL_ORDERS = await this.getOrdersBD();
        GLOBAL_ORDERS.push(...orders);
        await this.setOrdersBD(GLOBAL_ORDERS);
    },

    async updateStatus(id, status) {
        const ORDERS_BD = await getOrdersBD();
        const targetOrder = ORDERS_BD.find(order => order.id === id); 
        targetOrder.status = status;
        return this.setOrdersBD(GLOBAL_ORDERS);
    },

    async setMotoboyBD(id, motoboy) {
        const GLOBAL_ORDERS = await getOrdersBD();
        for (let i = 0; i < GLOBAL_ORDERS.length; i++) {
            const currentOrder = GLOBAL_ORDERS[i];
            if (currentOrder.id === id) {
                currentOrder.motoboy = motoboy;
                return this.setOrdersBD(GLOBAL_ORDERS);
            }
        }   
    },
    
    async updateOrdersBD(currentOrdersWithdraw) {
        const ORDERS_BD = await getOrdersBD();
        const ordersWithdrawBD = ORDERS_BD.filter(order => order.type === 'RETIRADA');
        const nonExistentOrders = [];
        
        for(let i = 0; i < currentOrdersWithdraw.length; i++) {
            const currentOrderWithdraw = currentOrdersWithdraw[i];
            const { id } = currentOrderWithdraw;
            let existOrder = false;
            for(let j = 0; j < ordersWithdrawBD.length; j++) {
                const orderWithdrawBD = ordersWithdrawBD[j];
    
                if (orderWithdrawBD.id === currentOrderWithdraw.id) {
                    orderWithdrawBD.total = currentOrderWithdraw.total;
                    existOrder = true;
                    break;
                }
            }
    
            if (!existOrder) {
                nonExistentOrders.push({ id });
            }
        }
    
        if (nonExistentOrders.length > 0) return nonExistentOrders;
    
        await this.setOrdersBD(GLOBAL_ORDERS);
    },

    async resetOrdersBD() {
        await this.setOrdersBD([]);
    },

    async resetResultBD() {
        fs.writeFileSync(path.resolve(__dirname, './data/result.json'), JSON.stringify({
            totalWithdraw: 0,
            totalDelivery: 0,
            total: 0
        }), 'utf-8');
    }
}





