import {Application, IRenderLayer, Renderer} from "pixi.js";
import type {ContainerChild} from "pixi.js/lib/scene/container/Container";
import {IAppService} from "../../types/general.ts";

export class AppService extends IAppService {
    get app(): Application {
        return <Application<Renderer>>this._app;
    }
    private _app: Application | undefined;

    public initialize(app:  Application) {
        this._app = app;
    }

    public addOnStage<U extends (ContainerChild | IRenderLayer)[]>(...children: U) {
        this._app?.stage.addChild(...children);
    }

    getCanvas() {
        if (!this._app) {
            throw new Error("Application not initialized");
        }
        return this._app.canvas;
    }





    // Add methods to handle application logic
    start() {
        console.log("Application started");
    }

    stop() {
        console.log("Application stopped");
    }
}