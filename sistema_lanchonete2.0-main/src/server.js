const path = require('node:path');
const fs = require('node:fs');
const express = require('express');

const { getServerOrders, filterNewOrders, calculateResult } = require('./orders-tools').module;

const { 
    getOrdersBD,
    setOrdersBD,
    setNewOrdersBD,
    setMotoboyBD,
    updateOrdersBD,
    updateStatus,
    resetOrdersBD 
} = require('./acess-bd').module;

const { SECONDS_TO_REQUEST } = JSON.parse(fs.readFileSync(path.resolve(__dirname, './config/config.json'), 'utf-8'));

const app = express();

let newOrdersDelivery;

app.set('views', path.resolve(__dirname, '../views'));
app.set('view engine', 'ejs');
app.use(express.static(path.resolve(__dirname, '../static')));
app.use(express.json());

app.get('/', async (req, res) => {
    res.render('index', { 
        ordersDelivery: await getOrdersBD('ENTREGA'),
        ordersWithdrawLength: (await getOrdersBD('RETIRADA')).length
    });
})

app.get('/update-orders', async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders?.();

    res.write('event: tick\n');
    res.write(`data: ${JSON.stringify(newOrdersDelivery)}\n\n`);
})

app.post('calculate-total', (req, res) => {
    let responseJson = '';
    req.on('data', (chunk) => {
        responseJson += chunk;
    })

    req.on('end', async () => {
        const ordersWithdraw = JSON.parse(responseJson);
        const nonExistentOrders = await updateOrdersBD(ordersWithdraw);

        if (nonExistentOrders) {
            res.json({
                sucess: false,
                nonExistentOrders
            })
            return;
        } 

        res.json({
            sucess: true,
            result: calculateResult()
        })
    })
})

app.post('/update-status', (req, res) => {
    let responseJson = '';
    req.on('data', (chunk) => {
        responseJson += chunk;
    })

    req.on('end', async () => {
        const { id, status } = JSON.parse(responseJson);
        await updateStatus(id, status); 
        res.json({ sucess: true });
    })
})

app.post('/motoboy', (req, res) => {
    let responseJson = '';
    req.on('data', (chunk) => {
        responseJson += chunk;
    })

    req.on('end', () => {
        const { id, motoboy } = JSON.parse(responseJson);
        setMotoboyBD(id, motoboy);
    })
})

(async () => {
    if (process.argv[2] === 'reset') {
        await resetOrdersBD();
        await resetResultBD();
        await setOrdersBD(
            await getServerOrders()
        );   
    } 
})().then(() => {
    app.listen(process.env.PORT || 3000, () => {
            console.log('Abrindo servidor na porta ' + PORT);
    });

    setInterval(async () => {
        const currentOrders = await getServerOrders();
        const ORDERS_BD = await getOrdersBD();
        const newOrders = filterNewOrders(ORDERS_BD, currentOrders);
        await setNewOrdersBD(newOrders);
        
        newOrdersDelivery = newOrders.filter(newOrder => newOrder.type === 'ENTREGA');
    }, SECONDS_TO_REQUEST * 1000);
})

